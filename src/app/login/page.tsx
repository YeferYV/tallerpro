import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck, Wrench } from "lucide-react";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="relative flex min-h-screen flex-col bg-surface lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Panel de marca */}
      <section className="relative isolate hidden overflow-hidden bg-[#0b1c30] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.28) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="pointer-events-none absolute -left-32 top-1/4 size-[420px] rounded-full bg-blue-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 size-[380px] rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-900/40">
            <Wrench className="size-6" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-lg font-bold leading-none tracking-tight">TallerPro</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-blue-200/80">
              Sistema de Gestión Automotriz
            </p>
          </div>
          <span className="ml-auto rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-blue-100">
            v1.0
          </span>
        </div>

        <div className="relative max-w-xl py-10">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-blue-100">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Plataforma operativa · Taller Central
          </p>
          <h1 className="text-[42px] font-bold leading-[1.08] tracking-tight xl:text-5xl">
            Control total y precisión para tu taller automotriz.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-blue-100/75">
            Órdenes de trabajo, bahías, almacén, destajos y finanzas en un solo panel.
            Diseñado para planchado y pintura, mecánica integral y servicio de alta demanda.
          </p>
          <div className="mt-9 grid max-w-lg grid-cols-3 gap-4">
            {[
              ["+38%", "Productividad en bahía"],
              ["100%", "Trazabilidad por OT"],
              ["18%", "IGV calculado automático"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-xl font-bold tabular-nums text-white">{value}</p>
                <p className="mt-1 text-[11px] leading-snug text-blue-100/65">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-blue-100/60">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" /> Cifrado TLS 1.3
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400" /> Servidores operativos
          </span>
          <span>Lima, Perú · PEN S/</span>
        </div>
      </section>

      {/* Formulario */}
      <section className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Wrench className="size-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-none text-on-surface">TallerPro</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-on-surface-variant">
              Gestión automotriz
            </p>
          </div>
        </div>

        <div className="w-full max-w-[420px]">
          <div className="mb-7">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              Acceso seguro
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-on-surface">Iniciar sesión</h2>
            <p className="mt-1.5 text-sm text-on-surface-variant">
              Accede al sistema de gestión del taller con tus credenciales corporativas.
            </p>
          </div>

          <div className="card p-6 sm:p-7">
            <LoginForm />
          </div>

          <div className="mt-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Perfiles autorizados
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Administrador, Jefe de taller, Asesor, Almacenero y Técnico.
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-on-surface-variant">
            © {new Date().getFullYear()} TallerPro Precision Ops. Todos los derechos reservados.
          </p>
        </div>
      </section>
    </div>
  );
}
