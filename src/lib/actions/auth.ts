"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { actionError, type ActionResult } from "@/lib/action-result";
import { loginSchema, zodErrors } from "@/lib/validation";

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return actionError("Revisa los datos ingresados.", zodErrors(parsed.error));
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirectTo: "/",
    });
    return { ok: true, message: "Sesión iniciada" };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return actionError("Credenciales no reconocidas. Verifica tu correo y contraseña.");
      }
      return actionError("No se pudo iniciar sesión. Inténtalo nuevamente.");
    }
    throw error;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
