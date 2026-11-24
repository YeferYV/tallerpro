"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { asistenciaSchema, idSchema, personalSchema, zodErrors } from "@/lib/validation";
import { prismaMessage, refreshAll, requireSession, todayDate } from "./helpers";

export async function createPersonal(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = personalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del colaborador.", zodErrors(parsed.error));
  }

  try {
    const personal = await prisma.personal.create({ data: parsed.data });
    refreshAll();
    return actionOk(`Colaborador ${personal.nombres} ${personal.apellidos} registrado.`, {
      id: personal.id,
    });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar al colaborador."));
  }
}

export async function updatePersonal(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Colaborador inválido.");

  const parsed = personalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del colaborador.", zodErrors(parsed.error));
  }

  try {
    await prisma.personal.update({ where: { id: idParsed.data }, data: parsed.data });
    refreshAll();
    return actionOk("Colaborador actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar al colaborador."));
  }
}

export async function deletePersonal(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Colaborador inválido.");

  try {
    const [detalles, gastos, servicios] = await Promise.all([
      prisma.ordenDetalleServicio.count({ where: { personalId: parsed.data } }),
      prisma.gastoSalida.count({ where: { personalId: parsed.data } }),
      prisma.servicioCatalogo.count({ where: { personalDefaultId: parsed.data } }),
    ]);
    if (detalles + gastos + servicios > 0) {
      return actionError(
        "No se puede eliminar: el colaborador tiene servicios, órdenes o pagos asociados. Puedes marcarlo como inactivo.",
      );
    }
    await prisma.personal.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Colaborador eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar al colaborador."));
  }
}

export async function marcarAsistencia(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireSession();
  const parsed = asistenciaSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("No se pudo registrar la asistencia.", zodErrors(parsed.error));
  }

  const fecha = todayDate();
  try {
    await prisma.asistenciaPersonal.upsert({
      where: { personalId_fecha: { personalId: parsed.data.personalId, fecha } },
      create: {
        personalId: parsed.data.personalId,
        fecha,
        estado: parsed.data.estado,
        horaIngreso: parsed.data.estado === "PRESENTE" ? new Date() : null,
        observacion: parsed.data.observacion,
      },
      update: {
        estado: parsed.data.estado,
        horaIngreso: parsed.data.estado === "PRESENTE" ? new Date() : null,
        observacion: parsed.data.observacion,
      },
    });
    refreshAll();
    return actionOk("Asistencia registrada.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar la asistencia."));
  }
}

export async function marcarAsistenciaDia(personalId: string, estado: string): Promise<ActionResult> {
  await requireSession();
  const parsed = asistenciaSchema.safeParse({ personalId, estado });
  if (!parsed.success) return actionError("Datos de asistencia inválidos.");

  const fecha = todayDate();
  try {
    await prisma.asistenciaPersonal.upsert({
      where: { personalId_fecha: { personalId: parsed.data.personalId, fecha } },
      create: {
        personalId: parsed.data.personalId,
        fecha,
        estado: parsed.data.estado,
        horaIngreso: parsed.data.estado === "PRESENTE" ? new Date() : null,
      },
      update: {
        estado: parsed.data.estado,
        horaIngreso: parsed.data.estado === "PRESENTE" ? new Date() : null,
      },
    });
    refreshAll();
    return actionOk(`Asistencia marcada como ${parsed.data.estado.toLowerCase()}.`);
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar la asistencia."));
  }
}

export async function togglePersonalActivo(id: string, activo: boolean): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Colaborador inválido.");
  try {
    await prisma.personal.update({ where: { id: parsed.data }, data: { activo } });
    refreshAll();
    return actionOk(activo ? "Colaborador activado." : "Colaborador marcado como inactivo.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el estado."));
  }
}
