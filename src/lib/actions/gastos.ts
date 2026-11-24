"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { gastoSchema, idSchema, pagoDestajoSchema, zodErrors } from "@/lib/validation";
import { padNumber, round2 } from "@/lib/format";
import { nextCode, prismaMessage, refreshAll, requireSession, todayDate } from "./helpers";

async function gastoCode(offset = 0) {
  const count = await prisma.gastoSalida.count();
  const year = new Date().getFullYear();
  return nextCode(
    async (code) => Boolean(await prisma.gastoSalida.findUnique({ where: { codigoGasto: code } })),
    `GAS-${year}-`,
    count + 1 + offset,
    4,
  );
}

export async function createGasto(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = gastoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del gasto.", zodErrors(parsed.error));
  }

  try {
    const codigoGasto = await gastoCode();
    const gasto = await prisma.gastoSalida.create({
      data: {
        codigoGasto,
        fecha: parsed.data.fecha,
        concepto: parsed.data.concepto,
        categoria: parsed.data.categoria,
        tipo: parsed.data.tipo,
        monto: parsed.data.monto,
        medioPago: parsed.data.medioPago,
        estado: parsed.data.estado,
        personalId: parsed.data.personalId,
        ordenId: parsed.data.ordenId,
        observaciones: parsed.data.observaciones,
      },
    });
    refreshAll();
    return actionOk(`Gasto ${gasto.codigoGasto} registrado por ${gasto.monto}.`, { id: gasto.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el gasto."));
  }
}

export async function toggleEstadoGasto(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Gasto inválido.");

  try {
    const gasto = await prisma.gastoSalida.findUnique({ where: { id: parsed.data } });
    if (!gasto) return actionError("El gasto ya no existe.");
    await prisma.gastoSalida.update({
      where: { id: parsed.data },
      data: { estado: gasto.estado === "PAGADO" ? "PENDIENTE" : "PAGADO" },
    });
    refreshAll();
    return actionOk(
      gasto.estado === "PAGADO" ? "Gasto marcado como pendiente." : "Gasto marcado como pagado.",
    );
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el gasto."));
  }
}

export async function deleteGasto(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Gasto inválido.");
  try {
    await prisma.gastoSalida.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Gasto eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el gasto."));
  }
}

export async function pagarDestajo(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = pagoDestajoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Selecciona un técnico y medio de pago.", zodErrors(parsed.error));
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const personal = await tx.personal.findUnique({ where: { id: parsed.data.personalId } });
      if (!personal) throw new Error("El colaborador no existe.");

      const detalles = await tx.ordenDetalleServicio.findMany({
        where: {
          personalId: parsed.data.personalId,
          destajoLiquidado: false,
          orden: { estado: { in: ["FINALIZADA", "ENTREGADA"] } },
        },
        include: { orden: { select: { numeroOt: true } } },
      });

      if (detalles.length === 0) {
        throw new Error("El colaborador no tiene destajos pendientes en órdenes finalizadas o entregadas.");
      }

      const total = round2(detalles.reduce((acc, detalle) => acc + Number(detalle.montoDestajo), 0));
      const year = new Date().getFullYear();
      const codigoGasto = await nextCode(
        async (code) => Boolean(await tx.gastoSalida.findUnique({ where: { codigoGasto: code } })),
        `GAS-${year}-`,
        (await tx.gastoSalida.count()) + 1,
        4,
      );

      const gasto = await tx.gastoSalida.create({
        data: {
          codigoGasto,
          fecha: todayDate(),
          concepto: `Liquidación de destajo — ${personal.nombres} ${personal.apellidos}`,
          categoria: "PAGO_PERSONAL_DESTAJO",
          tipo: "VARIABLE",
          monto: total,
          medioPago: parsed.data.medioPago,
          estado: "PAGADO",
          personalId: personal.id,
          observaciones: `${detalles.length} servicio(s) liquidado(s): ${detalles
            .map((detalle) => detalle.orden.numeroOt)
            .join(", ")}`,
        },
      });

      await tx.ordenDetalleServicio.updateMany({
        where: { id: { in: detalles.map((detalle) => detalle.id) } },
        data: { destajoLiquidado: true },
      });

      return {
        gasto: gasto.codigoGasto,
        total,
        nombre: `${personal.nombres} ${personal.apellidos}`,
        cantidad: detalles.length,
      };
    });

    refreshAll();
    return actionOk(
      `Se pagó ${result.total.toFixed(2)} a ${result.nombre} (${result.cantidad} servicios). Gasto ${result.gasto}.`,
      { total: result.total },
    );
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo realizar la liquidación de destajos."));
  }
}

export async function createGastoCodigoPreview() {
  return gastoCode();
}

export async function gastoSequencePreview() {
  return `GAS-${new Date().getFullYear()}-${padNumber((await prisma.gastoSalida.count()) + 1, 4)}`;
}
