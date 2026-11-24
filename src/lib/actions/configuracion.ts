"use server";

import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import {
  cuentaSchema,
  empresaSchema,
  idSchema,
  usuarioSchema,
  usuarioUpdateSchema,
  zodErrors,
} from "@/lib/validation";
import { prismaMessage, refreshAll, requireRole, requireSession } from "./helpers";

const ADMIN_ROLES = ["ADMINISTRADOR", "JEFE_TALLER"] as const;

export async function updateEmpresa(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireRole([...ADMIN_ROLES]);
  const parsed = empresaSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos de la empresa.", zodErrors(parsed.error));
  }

  try {
    const data = {
      razonSocial: parsed.data.razonSocial,
      ruc: parsed.data.ruc,
      telefono: parsed.data.telefono,
      email: parsed.data.email?.toLowerCase(),
      direccion: parsed.data.direccion,
      logoUrl: parsed.data.logoUrl,
      igvPorcentaje: parsed.data.igvPorcentaje,
    };
    await prisma.configuracionEmpresa.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
    refreshAll();
    return actionOk("Información de la empresa actualizada.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar la empresa."));
  }
}

export async function createCuenta(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireRole([...ADMIN_ROLES]);
  const parsed = cuentaSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos de la cuenta.", zodErrors(parsed.error));
  }

  try {
    await prisma.configuracionEmpresa.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        razonSocial: "TallerPro Precision Ops S.A.C.",
        ruc: "20601234567",
        telefono: "+51 999 888 777",
        direccion: "Av. Los Próceres 245, Lima",
      },
      update: {},
    });

    await prisma.cuentaBancaria.create({
      data: { ...parsed.data, configId: 1 },
    });
    refreshAll();
    return actionOk("Cuenta bancaria agregada.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo agregar la cuenta bancaria."));
  }
}

export async function deleteCuenta(id: string): Promise<ActionResult> {
  await requireRole([...ADMIN_ROLES]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Cuenta inválida.");
  try {
    await prisma.cuentaBancaria.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Cuenta bancaria eliminada.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar la cuenta."));
  }
}

export async function createUsuario(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMINISTRADOR"]);
  const parsed = usuarioSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del usuario.", zodErrors(parsed.error));
  }

  try {
    const passwordHash = await hash(parsed.data.password, 12);
    const usuario = await prisma.usuario.create({
      data: {
        nombreCompleto: parsed.data.nombreCompleto,
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        rol: parsed.data.rol,
        telefono: parsed.data.telefono,
        activo: parsed.data.activo,
      },
    });
    refreshAll();
    return actionOk(`Usuario ${usuario.email} creado correctamente.`, { id: usuario.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo crear el usuario."));
  }
}

export async function updateUsuario(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMINISTRADOR"]);
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Usuario inválido.");

  const parsed = usuarioUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del usuario.", zodErrors(parsed.error));
  }

  try {
    const data: {
      nombreCompleto: string;
      email: string;
      rol: (typeof parsed.data)["rol"];
      telefono?: string;
      activo: boolean;
      passwordHash?: string;
    } = {
      nombreCompleto: parsed.data.nombreCompleto,
      email: parsed.data.email.toLowerCase(),
      rol: parsed.data.rol,
      telefono: parsed.data.telefono,
      activo: parsed.data.activo,
    };
    if (parsed.data.password) data.passwordHash = await hash(parsed.data.password, 12);

    await prisma.usuario.update({ where: { id: idParsed.data }, data });
    refreshAll();
    return actionOk("Usuario actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el usuario."));
  }
}

export async function toggleUsuarioActivo(id: string): Promise<ActionResult> {
  const current = await requireRole(["ADMINISTRADOR"]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Usuario inválido.");
  if (parsed.data === current.id) return actionError("No puedes desactivar tu propio usuario.");

  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: parsed.data } });
    if (!usuario) return actionError("El usuario ya no existe.");
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { activo: !usuario.activo },
    });
    refreshAll();
    return actionOk(usuario.activo ? "Usuario desactivado." : "Usuario activado.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo cambiar el estado del usuario."));
  }
}

export async function deleteUsuario(id: string): Promise<ActionResult> {
  const current = await requireRole(["ADMINISTRADOR"]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Usuario inválido.");
  if (parsed.data === current.id) return actionError("No puedes eliminar tu propio usuario.");

  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: parsed.data } });
    if (!usuario) return actionError("El usuario ya no existe.");
    if (usuario.rol === "ADMINISTRADOR" && usuario.activo) {
      const admins = await prisma.usuario.count({
        where: { rol: "ADMINISTRADOR", activo: true, id: { not: usuario.id } },
      });
      if (admins === 0) return actionError("Debe existir al menos un administrador activo.");
    }
    await prisma.usuario.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Usuario eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el usuario."));
  }
}

export async function updatePerfil(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireSession();
  const nombreCompleto = String(formData.get("nombreCompleto") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim();
  if (nombreCompleto.length < 3) return actionError("Ingresa tu nombre completo.");
  try {
    await prisma.usuario.update({
      where: { id: user.id },
      data: { nombreCompleto, telefono: telefono || null },
    });
    refreshAll();
    return actionOk("Perfil actualizado. Vuelve a iniciar sesión si cambiaste tu nombre.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el perfil."));
  }
}
