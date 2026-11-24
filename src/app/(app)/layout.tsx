import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <AppShell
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
