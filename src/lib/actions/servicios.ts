"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { idSchema, servicioSchema, zodErrors } from "@/lib/validation";
import { nextCode, prismaMessage, refreshAll, requireSession } from "./helpers";
import { padNumber } from "@/lib/format";

export async function createServicio(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = servicioSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del servicio.", zodErrors(parsed.error));
  }

  try {
    const codigo =
      parsed.data.codigo?.trim().toUpperCase() ||
      (await nextCode(
        async (code) => Boolean(await prisma.servicioCatalogo.findUnique({ where: { codigo: code } })),
        `SER-`,
        (await prisma.servicioCatalogo.count()) + 1,
        3,
      ));

    const servicio = await prisma.servicioCatalogo.create({
      data: {
        codigo,
        nombre: parsed.data.nombre,
        especialidad: parsed.data.especialidad,
        descripcion: parsed.data.descripcion,
        precioBase: parsed.data.precioBase,
        tiempoEstimadoHoras: parsed.data.tiempoEstimadoHoras,
        personalDefaultId: parsed.data.personalDefaultId,
      },
    });

    refreshAll();
    return actionOk(`Servicio ${servicio.codigo} registrado correctamente.`, { id: servicio.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el servicio."));
  }
}

export async function updateServicio(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Servicio inválido.");

  const parsed = servicioSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del servicio.", zodErrors(parsed.error));
  }

  try {
    await prisma.servicioCatalogo.update({
      where: { id: idParsed.data },
      data: {
        codigo: parsed.data.codigo?.trim().toUpperCase() || undefined,
        nombre: parsed.data.nombre,
        especialidad: parsed.data.especialidad,
        descripcion: parsed.data.descripcion,
        precioBase: parsed.data.precioBase,
        tiempoEstimadoHoras: parsed.data.tiempoEstimadoHoras,
        personalDefaultId: parsed.data.personalDefaultId,
      },
    });
    refreshAll();
    return actionOk("Servicio actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el servicio."));
  }
}

export async function deleteServicio(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Servicio inválido.");

  try {
    const [ordenes, cotizaciones] = await Promise.all([
      prisma.ordenDetalleServicio.count({ where: { servicioId: parsed.data } }),
      prisma.cotizacionDetalle.count({ where: { servicioId: parsed.data } }),
    ]);
    if (ordenes > 0 || cotizaciones > 0) {
      return actionError("No se puede eliminar: el servicio ya está usado en órdenes o cotizaciones.");
    }
    await prisma.servicioCatalogo.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Servicio eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el servicio."));
  }
}

export async function ensureServicioCodes() {
  const count = await prisma.servicioCatalogo.count();
  return `SER-${padNumber(count + 1, 3)}`;
}
