import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const config = await prisma.configuracionEmpresa.findUnique({
    where: { id: 1 },
    select: { logoUrl: true },
  });

  return (
    <AppShell
      logoUrl={config?.logoUrl ?? null}
      user={{
        name: session.user.name ?? "Usuario TallerPro",
        email: session.user.email ?? "",
        rol: session.user.rol,
      }}
    >
      {children}
    </AppShell>
  );
}
