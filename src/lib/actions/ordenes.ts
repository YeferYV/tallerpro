"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import {
  adelantoSchema,
  idSchema,
  ordenItemSchema,
  ordenPayloadSchema,
  ordenServicioSchema,
  updateOrdenEstadoSchema,
  zodErrors,
} from "@/lib/validation";
import { calcOrderTotals, calcTotals, padNumber, round2 } from "@/lib/format";
import { jsonPayload, nextCode, prismaMessage, refreshAll, requireSession } from "./helpers";

async function recalcOrden(tx: Prisma.TransactionClient, ordenId: string) {
  const [servicios, items, orden] = await Promise.all([
    tx.ordenDetalleServicio.findMany({ where: { ordenId } }),
    tx.ordenDetalleItem.findMany({ where: { ordenId } }),
    tx.ordenTrabajo.findUniqueOrThrow({ where: { id: ordenId } }),
  ]);

  const totals = calcOrderTotals(
    [...servicios, ...items].map((line) => ({
      cantidad: line.cantidad,
      precioUnitario: Number(line.precioUnitario),
    })),
    Number(orden.descuento),
  );
  const saldoPendiente = round2(Math.max(0, totals.total - Number(orden.montoAdelanto)));

  await tx.ordenTrabajo.update({
    where: { id: ordenId },
    data: { ...totals, saldoPendiente },
  });

  return totals;
}

async function generateOtNumber(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();
  const count = await tx.ordenTrabajo.count();
  return nextCode(
    async (code) => Boolean(await tx.ordenTrabajo.findUnique({ where: { numeroOt: code } })),
    `OT-${year}-`,
    count + 1,
    4,
  );
}

export async function createOrden(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireSession();
  const payload = jsonPayload(formData);
  const parsed = ordenPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return actionError("Revisa los datos de la orden.", zodErrors(parsed.error));
  }

  const data = parsed.data;
  if (data.fechaEntregaEstimada < data.fechaIngreso) {
    return actionError("La fecha de entrega no puede ser anterior a la fecha de ingreso.");
  }

  const lines = [...data.servicios, ...data.items];
  const baseTotals = calcTotals(lines);
  if (data.descuento > baseTotals.subtotal) {
    return actionError("El descuento no puede superar el subtotal de la orden.");
  }
  const totals = calcOrderTotals(lines, data.descuento);
  if (data.montoAdelanto > totals.total) {
    return actionError("El adelanto no puede superar el total de la orden.");
  }

  const vehicle = await prisma.vehiculo.findUnique({ where: { id: data.vehiculoId } });
  if (!vehicle || vehicle.clienteId !== data.clienteId) {
    return actionError("El vehículo seleccionado no pertenece al cliente.");
  }

  const serviceIds = [...new Set(data.servicios.map((line) => line.servicioId))];
  const personalIds = [...new Set(data.servicios.map((line) => line.personalId))];
  const itemIds = [...new Set(data.items.map((line) => line.itemId))];

  const [servicios, personal, items] = await Promise.all([
    prisma.servicioCatalogo.findMany({ where: { id: { in: serviceIds } } }),
    prisma.personal.findMany({ where: { id: { in: personalIds }, activo: true } }),
    prisma.almacenInventario.findMany({ where: { id: { in: itemIds } } }),
  ]);

  if (servicios.length !== serviceIds.length) return actionError("Uno de los servicios ya no existe.");
  if (personal.length !== personalIds.length) return actionError("Uno de los técnicos no está activo.");
  if (items.length !== itemIds.length) return actionError("Uno de los materiales ya no existe.");

  const requestedByItem = new Map<string, number>();
  for (const line of data.items) {
    requestedByItem.set(line.itemId, (requestedByItem.get(line.itemId) ?? 0) + line.cantidad);
  }
  for (const item of items) {
    const requested = requestedByItem.get(item.id) ?? 0;
    if (requested > item.stockActual) {
      return actionError(
        `Stock insuficiente de ${item.codigoSku}. Disponible: ${item.stockActual} ${item.unidadMedida}.`,
      );
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const numeroOt = await generateOtNumber(tx);
      const saldoPendiente = round2(Math.max(0, totals.total - data.montoAdelanto));

      const orden = await tx.ordenTrabajo.create({
        data: {
          numeroOt,
          clienteId: data.clienteId,
          vehiculoId: data.vehiculoId,
          fechaIngreso: data.fechaIngreso,
          fechaEntregaEstimada: data.fechaEntregaEstimada,
          estado: "EN_PROCESO",
          subtotal: totals.subtotal,
          descuento: totals.descuento,
          igv: totals.igv,
          total: totals.total,
          montoAdelanto: data.montoAdelanto,
          saldoPendiente,
          observaciones: data.observaciones,
          detallesServicios: {
            create: data.servicios.map((line) => ({
              servicioId: line.servicioId,
              personalId: line.personalId,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              montoDestajo: line.montoDestajo,
            })),
          },
          detallesItems: {
            create: data.items.map((line) => ({
              itemId: line.itemId,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              subtotal: round2(line.cantidad * line.precioUnitario),
            })),
          },
        },
      });

      for (const line of data.items) {
        await tx.almacenInventario.update({
          where: { id: line.itemId },
          data: { stockActual: { decrement: line.cantidad } },
        });
        await tx.movimientoAlmacen.create({
          data: {
            itemId: line.itemId,
            tipo: "SALIDA_CONSUMO",
            cantidad: line.cantidad,
            referencia: numeroOt,
            responsableId: user.id,
            observacion: "Consumo en orden de trabajo",
          },
        });
      }

      return { id: orden.id, numeroOt: orden.numeroOt };
    });

    refreshAll();
    return actionOk(`Orden ${result.numeroOt} generada correctamente.`, {
      id: result.id,
      numeroOt: result.numeroOt,
    });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo generar la orden de trabajo."));
  }
}

export async function updateOrden(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireSession();
  const parsedId = idSchema.safeParse(formData.get("id"));
  const parsed = ordenPayloadSchema.safeParse(jsonPayload(formData));
  if (!parsedId.success) return actionError("Orden inválida.");
  if (!parsed.success) return actionError("Revisa los datos de la orden.", zodErrors(parsed.error));

  const data = parsed.data;
  if (data.fechaEntregaEstimada < data.fechaIngreso) {
    return actionError("La fecha de entrega no puede ser anterior a la fecha de ingreso.");
  }

  const lines = [...data.servicios, ...data.items];
  const baseTotals = calcTotals(lines);
  if (data.descuento > baseTotals.subtotal) {
    return actionError("El descuento no puede superar el subtotal de la orden.");
  }
  const totals = calcOrderTotals(lines, data.descuento);
  if (data.montoAdelanto > totals.total) {
    return actionError("El adelanto no puede superar el total de la orden.");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenTrabajo.findUnique({
        where: { id: parsedId.data },
        include: { detallesServicios: true, detallesItems: true },
      });
      if (!orden) throw new Error("La orden ya no existe.");
      if (["FINALIZADA", "ENTREGADA", "ANULADA"].includes(orden.estado)) {
        throw new Error("No se puede editar una orden finalizada, entregada o anulada.");
      }
      if (orden.detallesServicios.some((line) => line.destajoLiquidado)) {
        throw new Error("No se puede editar una orden con destajos liquidados.");
      }

      const vehicle = await tx.vehiculo.findUnique({ where: { id: data.vehiculoId } });
      if (!vehicle || vehicle.clienteId !== data.clienteId) {
        throw new Error("El vehículo seleccionado no pertenece al cliente.");
      }

      const serviceIds = [...new Set(data.servicios.map((line) => line.servicioId))];
      const personalIds = [...new Set(data.servicios.map((line) => line.personalId))];
      const oldServiceIds = new Set(orden.detallesServicios.map((line) => line.servicioId));
      const oldPersonalIds = new Set(orden.detallesServicios.map((line) => line.personalId));
      const oldItemQuantities = new Map<string, number>();
      const newItemQuantities = new Map<string, number>();
      for (const line of orden.detallesItems) {
        oldItemQuantities.set(line.itemId, (oldItemQuantities.get(line.itemId) ?? 0) + line.cantidad);
      }
      for (const line of data.items) {
        newItemQuantities.set(line.itemId, (newItemQuantities.get(line.itemId) ?? 0) + line.cantidad);
      }
      const itemIds = [...new Set([...oldItemQuantities.keys(), ...newItemQuantities.keys()])];

      const [servicios, personal, items] = await Promise.all([
        tx.servicioCatalogo.findMany({ where: { id: { in: serviceIds } } }),
        tx.personal.findMany({ where: { id: { in: personalIds } } }),
        tx.almacenInventario.findMany({ where: { id: { in: itemIds } } }),
      ]);
      if (servicios.length !== serviceIds.length) throw new Error("Uno de los servicios ya no existe.");
      if (personal.length !== personalIds.length) throw new Error("Uno de los técnicos ya no existe.");
      if (items.length !== itemIds.length) throw new Error("Uno de los materiales ya no existe.");
      if (servicios.some((service) => !service.activo && !oldServiceIds.has(service.id))) {
        throw new Error("No se pueden agregar servicios inactivos.");
      }
      if (personal.some((person) => !person.activo && !oldPersonalIds.has(person.id))) {
        throw new Error("No se pueden asignar técnicos inactivos.");
      }

      const itemMap = new Map(items.map((item) => [item.id, item]));
      for (const [itemId, requested] of newItemQuantities) {
        const item = itemMap.get(itemId);
        const available = (item?.stockActual ?? 0) + (oldItemQuantities.get(itemId) ?? 0);
        if (!item || requested > available) {
          throw new Error(
            `Stock insuficiente de ${item?.codigoSku ?? "un material"}. Disponible: ${
              item?.stockActual ?? 0
            } ${item?.unidadMedida ?? ""}.`,
          );
        }
      }

      for (const itemId of itemIds) {
        const delta = (oldItemQuantities.get(itemId) ?? 0) - (newItemQuantities.get(itemId) ?? 0);
        if (delta === 0) continue;

        await tx.almacenInventario.update({
          where: { id: itemId },
          data: { stockActual: delta > 0 ? { increment: delta } : { decrement: -delta } },
        });
        await tx.movimientoAlmacen.create({
          data: {
            itemId,
            tipo: delta > 0 ? "DEVOLUCION" : "SALIDA_CONSUMO",
            cantidad: Math.abs(delta),
            referencia: orden.numeroOt,
            responsableId: user.id,
            observacion:
              delta > 0
                ? "Devolución de material por actualización de orden"
                : "Consumo adicional por actualización de orden",
          },
        });
      }

      await tx.ordenTrabajo.update({
        where: { id: orden.id },
        data: {
          clienteId: data.clienteId,
          vehiculoId: data.vehiculoId,
          fechaIngreso: data.fechaIngreso,
          fechaEntregaEstimada: data.fechaEntregaEstimada,
          subtotal: totals.subtotal,
          descuento: totals.descuento,
          igv: totals.igv,
          total: totals.total,
          montoAdelanto: data.montoAdelanto,
          saldoPendiente: round2(Math.max(0, totals.total - data.montoAdelanto)),
          observaciones: data.observaciones,
          detallesServicios: {
            deleteMany: {},
            create: data.servicios.map((line) => ({
              servicioId: line.servicioId,
              personalId: line.personalId,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              montoDestajo: line.montoDestajo,
            })),
          },
          detallesItems: {
            deleteMany: {},
            create: data.items.map((line) => ({
              itemId: line.itemId,
              cantidad: line.cantidad,
              precioUnitario: line.precioUnitario,
              subtotal: round2(line.cantidad * line.precioUnitario),
            })),
          },
        },
      });
    });

    refreshAll();
    return actionOk("Orden de trabajo actualizada correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar la orden de trabajo."));
  }
}

export async function updateOrdenEstado(ordenId: string, estado: string): Promise<ActionResult> {
  await requireSession();
  const parsed = updateOrdenEstadoSchema.safeParse({ ordenId, estado });
  if (!parsed.success) return actionError("Datos de la orden inválidos.");

  try {
    await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenTrabajo.findUnique({ where: { id: parsed.data.ordenId } });
      if (!orden) throw new Error("La orden ya no existe.");

      await tx.ordenTrabajo.update({
        where: { id: orden.id },
        data: {
          estado: parsed.data.estado,
          fechaEntregaReal:
            parsed.data.estado === "ENTREGADA" ? new Date() : orden.fechaEntregaReal ?? null,
        },
      });

    });

    refreshAll();
    return actionOk(`Orden actualizada a estado ${parsed.data.estado}.`);
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el estado de la orden."));
  }
}

export async function anularOrden(ordenId: string): Promise<ActionResult> {
  const result = await updateOrdenEstado(ordenId, "ANULADA");
  return result.ok ? actionOk("Orden anulada correctamente.") : result;
}

export async function updateAdelanto(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = adelantoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa el monto del adelanto.", zodErrors(parsed.error));
  }

  try {
    const orden = await prisma.ordenTrabajo.findUnique({ where: { id: parsed.data.ordenId } });
    if (!orden) return actionError("La orden ya no existe.");
    const total = Number(orden.total);
    if (parsed.data.montoAdelanto > total) {
      return actionError("El adelanto no puede superar el total de la orden.");
    }

    await prisma.ordenTrabajo.update({
      where: { id: orden.id },
      data: {
        montoAdelanto: parsed.data.montoAdelanto,
        saldoPendiente: round2(total - parsed.data.montoAdelanto),
      },
    });
    refreshAll();
    return actionOk("Adelanto y saldo actualizados correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el adelanto."));
  }
}

export async function addServicioToOrden(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireSession();
  const parsed = ordenServicioSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del servicio.", zodErrors(parsed.error));
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.ordenDetalleServicio.create({
        data: {
          ordenId: parsed.data.ordenId,
          servicioId: parsed.data.servicioId,
          personalId: parsed.data.personalId,
          cantidad: parsed.data.cantidad,
          precioUnitario: parsed.data.precioUnitario,
          montoDestajo: parsed.data.montoDestajo,
        },
      });
      await recalcOrden(tx, parsed.data.ordenId);
    });
    refreshAll();
    return actionOk("Servicio agregado a la orden.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo agregar el servicio."));
  }
}

export async function addItemToOrden(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireSession();
  const parsed = ordenItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del material.", zodErrors(parsed.error));
  }

  try {
    await prisma.$transaction(async (tx) => {
      const [orden, item] = await Promise.all([
        tx.ordenTrabajo.findUnique({ where: { id: parsed.data.ordenId } }),
        tx.almacenInventario.findUnique({ where: { id: parsed.data.itemId } }),
      ]);
      if (!orden) throw new Error("La orden ya no existe.");
      if (!item) throw new Error("El material ya no existe.");
      if (item.stockActual < parsed.data.cantidad) {
        throw new Error(
          `Stock insuficiente de ${item.codigoSku}. Disponible: ${item.stockActual} ${item.unidadMedida}.`,
        );
      }

      await tx.ordenDetalleItem.create({
        data: {
          ordenId: orden.id,
          itemId: item.id,
          cantidad: parsed.data.cantidad,
          precioUnitario: parsed.data.precioUnitario,
          subtotal: round2(parsed.data.cantidad * parsed.data.precioUnitario),
        },
      });
      await tx.almacenInventario.update({
        where: { id: item.id },
        data: { stockActual: { decrement: parsed.data.cantidad } },
      });
      await tx.movimientoAlmacen.create({
        data: {
          itemId: item.id,
          tipo: "SALIDA_CONSUMO",
          cantidad: parsed.data.cantidad,
          referencia: orden.numeroOt,
          responsableId: user.id,
          observacion: "Consumo adicional en orden de trabajo",
        },
      });
      await recalcOrden(tx, orden.id);
    });
    refreshAll();
    return actionOk("Material agregado a la orden.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo agregar el material."));
  }
}

export async function ordenPreviewNumber() {
  const count = await prisma.ordenTrabajo.count();
  return `OT-${new Date().getFullYear()}-${padNumber(count + 1, 4)}`;
}
