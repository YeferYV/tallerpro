import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { loginSchema, rolUsuario } from "@/lib/validation";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Correo electrónico", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const usuario = await prisma.usuario.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });

        if (!usuario || !usuario.activo) return null;

        const validPassword = await compare(parsed.data.password, usuario.passwordHash);
        if (!validPassword) return null;

        const rol = rolUsuario.safeParse(usuario.rol);
        if (!rol.success) return null;

        return {
          id: usuario.id,
          name: usuario.nombreCompleto,
          email: usuario.email,
          rol: rol.data,
          image: null,
        };
      },
    }),
  ],
});
