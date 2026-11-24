import type { DefaultSession } from "next-auth";

export type RolUsuario = "ADMINISTRADOR" | "JEFE_TALLER" | "ASESOR" | "ALMACENERO" | "TECNICO";

declare module "next-auth" {
  interface User {
    rol: RolUsuario;
  }

  interface Session {
    user: {
      id: string;
      rol: RolUsuario;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    rol?: RolUsuario;
  }
}
