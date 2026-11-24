"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { idSchema, proveedorSchema, zodErrors } from "@/lib/validation";
import { prismaMessage, refreshAll, requireSession } from "./helpers";

export async function createProveedor(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = proveedorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del proveedor.", zodErrors(parsed.error));
  }

  try {
    const proveedor = await prisma.proveedor.create({
      data: {
        ...parsed.data,
        email: parsed.data.email?.toLowerCase(),
      },
    });
    refreshAll();
    return actionOk(`Proveedor ${proveedor.razonSocial} registrado correctamente.`, { id: proveedor.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el proveedor."));
  }
}

export async function updateProveedor(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Proveedor inválido.");

  const parsed = proveedorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del proveedor.", zodErrors(parsed.error));
  }

  try {
    await prisma.proveedor.update({
      where: { id: idParsed.data },
      data: { ...parsed.data, email: parsed.data.email?.toLowerCase() },
    });
    refreshAll();
    return actionOk("Proveedor actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el proveedor."));
  }
}

export async function deleteProveedor(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Proveedor inválido.");

  try {
    const items = await prisma.almacenInventario.count({ where: { proveedorId: parsed.data } });
    if (items > 0) {
      return actionError("No se puede eliminar: el proveedor tiene materiales asociados en almacén.");
    }
    await prisma.proveedor.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Proveedor eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el proveedor."));
  }
}
