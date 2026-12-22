"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { cotizacionPayloadSchema, estadoCotizacion, idSchema, zodErrors } from "@/lib/validation";
import { calcTotals, round2 } from "@/lib/format";
import { jsonPayload, nextCode, prismaMessage, refreshAll, requireSession } from "./helpers";

async function generateQuoteCode() {
  const year = new Date().getFullYear();
  return nextCode(
    async (code) => Boolean(await prisma.cotizacion.findUnique({ where: { codigo: code } })),
    `COT-${year}-`,
    (await prisma.cotizacion.count()) + 1,
    4,
  );
}

export async function createCotizacion(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireSession();
  const payload = jsonPayload(formData);
  const parsed = cotizacionPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return actionError("Revisa los datos de la cotización.", zodErrors(parsed.error));
  }

  const data = parsed.data;
  if (data.estado === "RECHAZADA") {
    return actionError("Una cotización nueva no puede crearse como rechazada.");
  }
  const totals = calcTotals([...data.servicios, ...data.items]);
  const vehicle = await prisma.vehiculo.findUnique({ where: { id: data.vehiculoId } });
  if (!vehicle || vehicle.clienteId !== data.clienteId) {
    return actionError("El vehículo seleccionado no pertenece al cliente.");
  }

  const serviceIds = [...new Set(data.servicios.map((line) => line.servicioId))];
  const itemIds = [...new Set(data.items.map((line) => line.itemId))];
  const [servicios, items] = await Promise.all([
    prisma.servicioCatalogo.findMany({ where: { id: { in: serviceIds } } }),
    prisma.almacenInventario.findMany({ where: { id: { in: itemIds } } }),
  ]);
  if (servicios.length !== serviceIds.length) return actionError("Uno de los servicios ya no existe.");
  if (items.length !== itemIds.length) return actionError("Uno de los materiales ya no existe.");

  const servicioMap = new Map(servicios.map((servicio) => [servicio.id, servicio]));
  const itemMap = new Map(items.map((item) => [item.id, item]));

  try {
    const codigo = await generateQuoteCode();
    const cotizacion = await prisma.cotizacion.create({
      data: {
        codigo,
        clienteId: data.clienteId,
        vehiculoId: data.vehiculoId,
        fechaVigencia: data.fechaVigencia,
        subtotal: totals.subtotal,
        igv: totals.igv,
        total: totals.total,
        estado: data.estado,
        notas: data.notas,
        detalles: {
          create: [
            ...data.servicios.map((line) => ({
              tipo: "SERVICIO" as const,
              servicioId: line.servicioId,
              descripcion: servicioMap.get(line.servicioId)?.nombre ?? "Servicio",
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              subtotal: round2(line.cantidad * line.precioUnitario),
            })),
            ...data.items.map((line) => ({
              tipo: "REPUESTO" as const,
              itemId: line.itemId,
              descripcion: itemMap.get(line.itemId)?.descripcion ?? "Material",
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              subtotal: round2(line.cantidad * line.precioUnitario),
            })),
          ],
        },
      },
    });

    refreshAll();
    return actionOk(`Cotización ${cotizacion.codigo} registrada correctamente.`, { id: cotizacion.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar la cotización."));
  }
}

export async function updateCotizacion(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(formData.get("id"));
  const parsed = cotizacionPayloadSchema.safeParse(jsonPayload(formData));
  if (!parsedId.success) return actionError("Cotización inválida.");
  if (!parsed.success) return actionError("Revisa los datos de la cotización.", zodErrors(parsed.error));

  const data = parsed.data;
  const vehicle = await prisma.vehiculo.findUnique({ where: { id: data.vehiculoId } });
  if (!vehicle || vehicle.clienteId !== data.clienteId) {
    return actionError("El vehículo seleccionado no pertenece al cliente.");
  }

  const serviceIds = [...new Set(data.servicios.map((line) => line.servicioId))];
  const itemIds = [...new Set(data.items.map((line) => line.itemId))];
  const [servicios, items] = await Promise.all([
    prisma.servicioCatalogo.findMany({ where: { id: { in: serviceIds } } }),
    prisma.almacenInventario.findMany({ where: { id: { in: itemIds } } }),
  ]);
  if (servicios.length !== serviceIds.length) return actionError("Uno de los servicios ya no existe.");
  if (items.length !== itemIds.length) return actionError("Uno de los materiales ya no existe.");

  const servicioMap = new Map(servicios.map((servicio) => [servicio.id, servicio]));
  const itemMap = new Map(items.map((item) => [item.id, item]));
  const totals = calcTotals([...data.servicios, ...data.items]);

  try {
    await prisma.$transaction(async (tx) => {
      const cotizacion = await tx.cotizacion.findUnique({
        where: { id: parsedId.data },
        include: {
          orden: { select: { id: true } },
          detalles: { select: { tipo: true, servicioId: true, itemId: true } },
        },
      });
      if (!cotizacion) throw new Error("La cotización ya no existe.");
      if (cotizacion.estado === "CONVERTIDA_A_OT" || cotizacion.orden) {
        throw new Error("No se puede editar una cotización convertida en orden de trabajo.");
      }
      if (
        cotizacion.detalles.some(
          (line) => (line.tipo === "SERVICIO" && !line.servicioId) || (line.tipo === "REPUESTO" && !line.itemId),
        )
      ) {
        throw new Error("No se puede editar una cotización con líneas vinculadas a registros eliminados.");
      }

      await tx.cotizacion.update({
        where: { id: cotizacion.id },
        data: {
          clienteId: data.clienteId,
          vehiculoId: data.vehiculoId,
          fechaVigencia: data.fechaVigencia,
          subtotal: totals.subtotal,
          igv: totals.igv,
          total: totals.total,
          estado: data.estado,
          notas: data.notas,
          detalles: {
            deleteMany: {},
            create: [
              ...data.servicios.map((line) => ({
                tipo: "SERVICIO",
                servicioId: line.servicioId,
                descripcion: servicioMap.get(line.servicioId)?.nombre ?? "Servicio",
                cantidad: line.cantidad,
                precioUnitario: line.precioUnitario,
                subtotal: round2(line.cantidad * line.precioUnitario),
              })),
              ...data.items.map((line) => ({
                tipo: "REPUESTO",
                itemId: line.itemId,
                descripcion: itemMap.get(line.itemId)?.descripcion ?? "Material",
                cantidad: line.cantidad,
                precioUnitario: line.precioUnitario,
                subtotal: round2(line.cantidad * line.precioUnitario),
              })),
            ],
          },
        },
      });
    });

    refreshAll();
    return actionOk("Cotización actualizada correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar la cotización."));
  }
}

export async function updateCotizacionEstado(cotizacionId: string, estado: string): Promise<ActionResult> {
  await requireSession();
  const id = idSchema.safeParse(cotizacionId);
  const estadoParsed = estadoCotizacion.safeParse(estado);
  if (!id.success || !estadoParsed.success) return actionError("Datos de la cotización inválidos.");
  if (estadoParsed.data === "CONVERTIDA_A_OT") {
    return actionError("Usa la acción «Convertir a OT» para generar la orden de trabajo.");
  }

  try {
    const cotizacion = await prisma.cotizacion.findUnique({ where: { id: id.data } });
    if (!cotizacion) return actionError("La cotización ya no existe.");
    if (cotizacion.estado === "CONVERTIDA_A_OT") {
      return actionError("La cotización ya fue convertida en orden de trabajo.");
    }
    await prisma.cotizacion.update({
      where: { id: cotizacion.id },
      data: { estado: estadoParsed.data },
    });
    refreshAll();
    return actionOk("Estado de cotización actualizado.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar la cotización."));
  }
}

export async function convertirCotizacion(cotizacionId: string): Promise<ActionResult> {
  const user = await requireSession();
  const id = idSchema.safeParse(cotizacionId);
  if (!id.success) return actionError("Cotización inválida.");

  try {
    const result = await prisma.$transaction(async (tx) => {
      const cotizacion = await tx.cotizacion.findUnique({
        where: { id: id.data },
        include: {
          detalles: { include: { servicio: true, item: true } },
          orden: true,
        },
      });

      if (!cotizacion) throw new Error("La cotización ya no existe.");
      if (cotizacion.estado !== "AUTORIZADA") {
        throw new Error("Solo las cotizaciones autorizadas pueden convertirse en orden de trabajo.");
      }
      if (cotizacion.orden) throw new Error("La cotización ya tiene una orden de trabajo asociada.");

      const servicios = cotizacion.detalles.filter((line) => line.tipo === "SERVICIO");
      const items = cotizacion.detalles.filter((line) => line.tipo === "REPUESTO");

      const tecnicos = await tx.personal.findMany({ where: { activo: true } });
      if (servicios.length > 0 && tecnicos.length === 0) {
        throw new Error("No hay técnicos activos para asignar los servicios de la cotización.");
      }

      const requestedByItem = new Map<string, number>();
      for (const line of items) {
        if (!line.itemId) throw new Error("La cotización tiene un material sin referencia.");
        requestedByItem.set(line.itemId, (requestedByItem.get(line.itemId) ?? 0) + line.cantidad);
      }
      for (const [itemId, cantidad] of requestedByItem) {
        const item = await tx.almacenInventario.findUnique({ where: { id: itemId } });
        if (!item) throw new Error("Uno de los materiales ya no existe.");
        if (item.stockActual < cantidad) {
          throw new Error(`Stock insuficiente de ${item.codigoSku} para convertir la cotización.`);
        }
      }

      const year = new Date().getFullYear();
      const numeroOt = await nextCode(
        async (code) => Boolean(await tx.ordenTrabajo.findUnique({ where: { numeroOt: code } })),
        `OT-${year}-`,
        (await tx.ordenTrabajo.count()) + 1,
        4,
      );

      const fechaIngreso = new Date();
      const fechaEntrega = new Date();
      fechaEntrega.setDate(fechaEntrega.getDate() + 5);

      const orden = await tx.ordenTrabajo.create({
        data: {
          numeroOt,
          cotizacionId: cotizacion.id,
          clienteId: cotizacion.clienteId,
          vehiculoId: cotizacion.vehiculoId,
          fechaIngreso,
          fechaEntregaEstimada: fechaEntrega,
          estado: "EN_PROCESO",
          subtotal: cotizacion.subtotal,
          igv: cotizacion.igv,
          total: cotizacion.total,
          montoAdelanto: 0,
          saldoPendiente: cotizacion.total,
          observaciones: "Generada desde cotización " + cotizacion.codigo,
          detallesServicios: {
            create: servicios.map((line) => ({
              servicioId: line.servicioId!,
              personalId: line.servicio?.personalDefaultId ?? tecnicos[0].id,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              montoDestajo: round2(Number(line.precioUnitario) * 0.25),
            })),
          },
          detallesItems: {
            create: items.map((line) => ({
              itemId: line.itemId!,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              subtotal: line.subtotal,
            })),
          },
        },
      });

      for (const line of items) {
        await tx.almacenInventario.update({
          where: { id: line.itemId! },
          data: { stockActual: { decrement: line.cantidad } },
        });
        await tx.movimientoAlmacen.create({
          data: {
            itemId: line.itemId!,
            tipo: "SALIDA_CONSUMO",
            cantidad: line.cantidad,
            referencia: numeroOt,
            responsableId: user.id,
            observacion: `Consumo desde cotización ${cotizacion.codigo}`,
          },
        });
      }

      await tx.cotizacion.update({
        where: { id: cotizacion.id },
        data: { estado: "CONVERTIDA_A_OT" },
      });

      return { id: orden.id, numeroOt: orden.numeroOt };
    });

    refreshAll();
    return actionOk(`Cotización convertida en la orden ${result.numeroOt}.`, result);
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo convertir la cotización."));
  }
}

export async function deleteCotizacion(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Cotización inválida.");

  try {
    const cotizacion = await prisma.cotizacion.findUnique({ where: { id: parsed.data } });
    if (!cotizacion) return actionError("La cotización ya no existe.");
    if (cotizacion.estado === "CONVERTIDA_A_OT") {
      return actionError("No se puede eliminar una cotización convertida en orden de trabajo.");
    }
    await prisma.cotizacion.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Cotización eliminada correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar la cotización."));
  }
}

export async function cotizacionPreviewCode() {
  return generateQuoteCode();
}
