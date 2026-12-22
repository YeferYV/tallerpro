"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  FileText,
  Hammer,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/stores/ui-store";
import { initials, ROL_LABEL } from "@/lib/format";
import { logoutAction } from "@/lib/actions/auth";

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    label: "Principal",
    items: [{ label: "Dashboard", href: "/", icon: LayoutDashboard }],
  },
  {
    label: "Operaciones",
    items: [
      { label: "Clientes", href: "/clientes", icon: Users },
      { label: "Cotizaciones", href: "/cotizaciones", icon: FileText },
      { label: "Órdenes de trabajo", href: "/ordenes", icon: Wrench },
      { label: "Programación", href: "/programacion", icon: CalendarDays },
    ],
  },
  {
    label: "Recursos",
    items: [
      { label: "Servicios", href: "/servicios", icon: Hammer },
      { label: "Almacén", href: "/almacen", icon: Package },
      { label: "Proveedores", href: "/proveedores", icon: ShoppingCart },
      { label: "Personal", href: "/personal", icon: BadgeCheck },
    ],
  },
  {
    label: "Administración",
    items: [
      { label: "Salidas", href: "/salidas", icon: Wallet },
      { label: "Reportes", href: "/reportes", icon: ChartNoAxesCombined },
      { label: "Configuración", href: "/configuracion", icon: Settings },
    ],
  },
];

const PAGE_LABELS: Record<string, string> = {
  clientes: "Clientes",
  ordenes: "Órdenes de trabajo",
  programacion: "Programación",
  servicios: "Servicios",
  almacen: "Almacén",
  proveedores: "Proveedores",
  personal: "Personal",
  salidas: "Salidas",
  reportes: "Reportes",
  configuracion: "Configuración",
  cotizaciones: "Cotizaciones",
};

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Logo({ logoUrl }: { logoUrl: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center shadow-sm",
          logoUrl ? "overflow-hidden rounded-xl bg-white" : "rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white",
        )}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Logotipo de TallerPro" className="size-full object-contain p-0.5" />
        ) : (
          <Wrench className="size-5" strokeWidth={2.2} />
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-base font-bold leading-none tracking-tight text-on-surface">
          TallerPro
        </span>
        <span className="mt-1 truncate text-[11px] leading-none text-on-surface-variant">
          Sistema de Gestión
        </span>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  user,
  logoUrl,
  onNavigate,
}: {
  pathname: string;
  user: { name: string; email: string; rol: string };
  logoUrl: string | null;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex min-h-full flex-col justify-between">
      <div>
        <div className="flex h-[72px] items-center border-b border-outline-variant/70 px-5">
          <Logo logoUrl={logoUrl} />
        </div>
        <nav className="flex flex-col gap-5 px-3 py-5" aria-label="Navegación principal">
          {NAV.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              <span className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant/80">
                {group.label}
              </span>
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("nav-link", active && "nav-link-active")}
                  >
                    <Icon className={cn("size-[18px]", active ? "text-primary" : "text-slate-400")} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-outline-variant/70 p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {initials(user.name)}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium leading-tight text-on-surface">{user.name}</span>
            <span className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wide text-primary">
              {ROL_LABEL[user.rol] ?? user.rol}
            </span>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="btn-icon hover:bg-red-50 hover:text-danger"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <div className="mt-1 flex items-center justify-between px-2 text-[10px] text-on-surface-variant">
          <span>TallerPro v1.0</span>
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500" /> Operativo
          </span>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  logoUrl,
  children,
}: {
  user: { name: string; email: string; rol: string };
  logoUrl: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
    setMenuOpen(false);
  }, [pathname, setSidebarOpen]);

  const segment = pathname.split("/").filter(Boolean)[0] ?? "";
  const currentLabel = pathname === "/" ? "Dashboard" : (PAGE_LABELS[segment] ?? "Detalle");

  return (
    <div className="min-h-screen bg-surface">
      <aside className="no-print fixed inset-y-0 left-0 z-50 hidden w-[260px] overflow-y-auto border-r border-outline-variant/70 bg-surface-container-lowest lg:block">
        <SidebarContent pathname={pathname} user={user} logoUrl={logoUrl} />
      </aside>

      {sidebarOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="animate-drawer-in relative h-full w-[280px] max-w-[85vw] overflow-y-auto border-r border-outline-variant bg-surface-container-lowest shadow-drawer">
            <button
              type="button"
              className="btn-icon absolute right-3 top-5 z-10"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú"
            >
              <X className="size-5" />
            </button>
            <SidebarContent
              pathname={pathname}
              user={user}
              logoUrl={logoUrl}
              onNavigate={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[260px]">
        <header className="no-print fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-outline-variant/70 bg-surface-container-lowest/95 px-4 backdrop-blur lg:left-[260px] lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn-icon lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="size-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <Link href="/" className="hidden transition-colors hover:text-primary sm:inline">
                Inicio
              </Link>
              <ChevronRight className="hidden size-3.5 text-slate-400 sm:inline" />
              <span className="font-semibold text-on-surface">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" className="btn-icon relative" aria-label="Notificaciones" title="Notificaciones">
              <Bell className="size-[18px]" />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-red-500 ring-2 ring-white" />
            </button>
            <div className="mx-1 h-6 w-px bg-outline-variant" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-surface-container-low"
                aria-expanded={menuOpen}
              >
                <div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                  {initials(user.name)}
                </div>
                <div className="hidden flex-col text-left sm:flex">
                  <span className="max-w-[160px] truncate text-xs font-medium leading-tight text-on-surface">
                    {user.name}
                  </span>
                  <span className="text-[10px] leading-tight text-on-surface-variant">
                    {ROL_LABEL[user.rol] ?? user.rol}
                  </span>
                </div>
              </button>
              {menuOpen ? (
                <div className="animate-fade-in absolute right-0 top-12 w-64 overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-drawer">
                  <div className="border-b border-outline-variant px-4 py-3">
                    <p className="truncate text-sm font-semibold text-on-surface">{user.name}</p>
                    <p className="truncate text-xs text-on-surface-variant">{user.email}</p>
                    <span className="mt-2 inline-flex rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">
                      {ROL_LABEL[user.rol] ?? user.rol}
                    </span>
                  </div>
                  <Link
                    href="/configuracion"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface"
                  >
                    <Settings className="size-4" /> Configuración
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
                    >
                      <LogOut className="size-4" /> Cerrar sesión
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-20 sm:px-6 lg:px-8 lg:pt-24">
          {children}
        </main>
      </div>
    </div>
  );
}
