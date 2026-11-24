import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import type { RolUsuario } from "@/types/next-auth";

export async function requireSession() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session.user;
}

export async function requireRole(roles: RolUsuario[]) {
  const user = await requireSession();
  if (!roles.includes(user.rol)) redirect("/");
  return user;
}

export function refreshAll() {
  revalidatePath("/", "layout");
}

export async function nextCode(
  exists: (code: string) => Promise<boolean>,
  prefix: string,
  start = 1,
  size = 4,
) {
  let n = start;
  while (n < start + 100000) {
    const code = `${prefix}${String(n).padStart(size, "0")}`;
    if (!(await exists(code))) return code;
    n += 1;
  }
  return `${prefix}${Date.now()}`;
}

export function prismaMessage(error: unknown, fallback = "Ocurrió un error al guardar los datos.") {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const fields = Array.isArray(error.meta?.target) ? error.meta.target.join(", ") : "un campo único";
      return `Ya existe un registro con ese valor (${fields}).`;
    }
    if (error.code === "P2003" || error.code === "P2014") {
      return "No se puede completar la operación porque el registro tiene información relacionada.";
    }
    if (error.code === "P2025") {
      return "El registro ya no existe o fue modificado por otro usuario.";
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function jsonPayload(formData: FormData) {
  const raw = formData.get("payload");
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function todayDate() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
