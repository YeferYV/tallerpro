"use server";

import { hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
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
const MAX_LOGO_SIZE = 3 * 1024 * 1024;
const logoDirectory = path.join(process.cwd(), "data", "company-logos");

async function validateLogoFile(file: File): Promise<{ error: string } | { bytes: Buffer; extension: string }> {
  if (file.size > MAX_LOGO_SIZE) {
    return { error: "El logotipo no puede superar los 3 MB." };
  }

  const extensions = new Map([
    ["image/png", "png"],
    ["image/jpeg", "jpg"],
    ["image/webp", "webp"],
  ]);
  const extension = extensions.get(file.type);
  if (!extension) {
    return { error: "El logotipo debe ser una imagen PNG, JPG o WebP." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const validSignature =
    file.type === "image/png"
      ? bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : file.type === "image/jpeg"
        ? bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : bytes.length >= 12 &&
          bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP";

  if (!validSignature || bytes.length > MAX_LOGO_SIZE) {
    return { error: "El archivo no coincide con un logotipo PNG, JPG o WebP válido." };
  }

  return { bytes, extension };
}

function storedLogoPath(logoUrl: string | null | undefined) {
  const prefix = "/api/company-logo/";
  if (!logoUrl?.startsWith(prefix)) return null;
  const filename = logoUrl.slice(prefix.length);
  if (
    path.basename(filename) !== filename ||
    !/^company-logo-[0-9a-f-]{36}\.(png|jpg|webp)$/.test(filename)
  ) {
    return null;
  }
  return path.join(logoDirectory, filename);
}

export async function updateEmpresa(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireRole([...ADMIN_ROLES]);
  const values = Object.fromEntries(formData);
  delete values.logo;
  const parsed = empresaSchema.safeParse(values);
  if (!parsed.success) {
    return actionError("Revisa los datos de la empresa.", zodErrors(parsed.error));
  }

  const logoValue = formData.get("logo");
  if (logoValue !== null && !(logoValue instanceof File)) {
    return actionError("El archivo de logotipo no es válido.", { logo: ["Selecciona un archivo de imagen válido."] });
  }
  const logoFile = logoValue instanceof File && logoValue.size > 0 ? logoValue : null;
  let newLogoPath: string | null = null;
  let saved = false;

  try {
    const current = await prisma.configuracionEmpresa.findUnique({ where: { id: 1 } });
    let logoUrl = current?.logoUrl ?? null;
    if (logoFile) {
      const validatedFile = await validateLogoFile(logoFile);
      if ("error" in validatedFile) {
        return actionError(validatedFile.error, { logo: [validatedFile.error] });
      }

      const filename = `company-logo-${randomUUID()}.${validatedFile.extension}`;
      await mkdir(logoDirectory, { recursive: true });
      const filePath = path.join(logoDirectory, filename);
      newLogoPath = filePath;
      await writeFile(filePath, validatedFile.bytes, { flag: "wx" });
      logoUrl = `/api/company-logo/${filename}`;
    }

    const data = {
      razonSocial: parsed.data.razonSocial,
      ruc: parsed.data.ruc,
      telefono: parsed.data.telefono,
      email: parsed.data.email?.toLowerCase(),
      direccion: parsed.data.direccion,
      logoUrl,
      igvPorcentaje: parsed.data.igvPorcentaje,
    };
    await prisma.configuracionEmpresa.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
    saved = true;

    const oldLogoPath = newLogoPath ? storedLogoPath(current?.logoUrl) : null;
    if (oldLogoPath) {
      await rm(oldLogoPath, { force: true }).catch((error: unknown) => {
        console.error("No se pudo eliminar el logotipo anterior.", error);
      });
    }

    refreshAll();
    return actionOk("Información de la empresa actualizada.");
  } catch (error) {
    if (newLogoPath && !saved) {
      await rm(newLogoPath, { force: true }).catch((cleanupError: unknown) => {
        console.error("No se pudo limpiar el archivo de logotipo temporal.", cleanupError);
      });
    }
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
        razonSocial: "TallerPro S.A.C.",
        ruc: "20601234567",
        telefono: "+51 999 888 777",
        direccion: "Cusco",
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
