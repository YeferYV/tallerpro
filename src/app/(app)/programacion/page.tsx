import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarDays, Wrench, Plus, CircleDot } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import {
  ESTADO_BAHIA,
  ESTADO_ORDEN,
  formatDate,
  money,
  toDateInput,
} from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Programación" };

type SearchParams = Promise<{ mes?: string }>;

const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const eventClass: Record<string, string> = {
  EN_ESPERA: "bg-amber-500 text-white hover:bg-amber-600",
  EN_PROCESO: "bg-blue-600 text-white hover:bg-blue-700",
  FINALIZADA: "bg-emerald-600 text-white hover:bg-emerald-700",
  ENTREGADA: "bg-slate-600 text-white hover:bg-slate-700",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parseMonth(value?: string) {
  const now = new Date();
  if (!value) return { year: now.getFullYear(), month: now.getMonth() };
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return { year: now.getFullYear(), month: now.getMonth() };
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (year < 2000 || year > 2100 || month < 0 || month > 11) {
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  return { year, month };
}

function monthKey(year: number, month: number) {
  return `${year}-${pad(month + 1)}`;
}

function weekdayIndex(date: Date) {
  return (date.getDay() + 6) % 7;
}

export default async function ProgramacionPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { year, month } = parseMonth(params.mes);
  const monthStart = new Date(year, month, 1);
  const nextMonthStart = new Date(year, month + 1, 1);
  const prevMonth = new Date(year, month - 1, 1);
  const nextMonth = new Date(year, month + 1, 1);
  const monthLabel = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" })
    .format(monthStart)
    .replace(/^./, (char) => char.toUpperCase());

  const [ordenes, bahias] = await Promise.all([
    prisma.ordenTrabajo.findMany({
      where: {
        fechaEntregaEstimada: { gte: monthStart, lt: nextMonthStart },
        estado: { not: "ANULADA" },
      },
      include: {
        cliente: true,
        vehiculo: true,
        bahia: true,
        detallesServicios: { include: { servicio: true } },
        detallesItems: true,
      },
      orderBy: { fechaEntregaEstimada: "asc" },
    }),
    prisma.bahiaTrabajo.findMany({
      orderBy: { id: "asc" },
      include: {
        ordenes: {
          where: { estado: { in: ["EN_PROCESO", "EN_ESPERA"] } },
          include: { vehiculo: true, cliente: true, detallesServicios: { include: { servicio: true } } },
          orderBy: { fechaEntregaEstimada: "asc" },
          take: 1,
        },
      },
    }),
  ]);

  const eventsByDay = new Map<string, typeof ordenes>();
  for (const orden of ordenes) {
    const key = toDateInput(orden.fechaEntregaEstimada);
    const current = eventsByDay.get(key) ?? [];
    current.push(orden);
    eventsByDay.set(key, current);
  }

  const leading = weekdayIndex(monthStart);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Math.ceil((leading + daysInMonth) / 7) * 7;
  const days = Array.from({ length: cells }, (_, index) => {
    const date = new Date(year, month, 1 - leading + index);
    return {
      date,
      key: toDateInput(date),
      inMonth: date.getMonth() === month,
      isToday: toDateInput(date) === toDateInput(new Date()),
    };
  });

  const statusCounts = { EN_ESPERA: 0, EN_PROCESO: 0, FINALIZADA: 0, ENTREGADA: 0 } as Record<string, number>;
  for (const orden of ordenes) {
    if (orden.estado in statusCounts) statusCounts[orden.estado] += 1;
  }
  const monthTotal = ordenes.length;
  const monthSales = ordenes.reduce((acc, orden) => acc + Number(orden.total), 0);
  const activeBays = bahias.filter((bahia) => bahia.ordenes.length > 0).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programación"
        subtitle="Consulta la programación mensual de los vehículos y sus órdenes de trabajo."
        actions={
          <>
            <Link href="/ordenes?nueva=1" className="btn btn-secondary">
              <Plus className="size-4" /> Nueva orden
            </Link>
            <Link href="/ordenes" className="btn btn-primary">
              <Wrench className="size-4" /> Órdenes de trabajo
            </Link>
          </>
        }
      />

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-outline-variant px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-primary">
              <CalendarDays className="size-5" />
            </span>
            <div>
              <h2 className="card-title">Cronograma de trabajos</h2>
              <p className="text-xs text-on-surface-variant">
                Entregas estimadas por día · {monthTotal} órdenes este mes
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" /> Pendiente
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-blue-600" /> En proceso
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-600" /> Finalizada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-slate-600" /> Entregada
              </span>
            </div>
            <div className="inline-flex items-center rounded-xl bg-surface-container-low p-1">
              <Link
                href={`/programacion?mes=${monthKey(prevMonth.getFullYear(), prevMonth.getMonth())}`}
                className="btn-icon size-8"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="size-4" />
              </Link>
              <span className="min-w-[148px] px-3 text-center text-sm font-semibold text-on-surface">
                {monthLabel}
              </span>
              <Link
                href={`/programacion?mes=${monthKey(nextMonth.getFullYear(), nextMonth.getMonth())}`}
                className="btn-icon size-8"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-7 border-b border-outline-variant bg-surface-container-low/70">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const events = eventsByDay.get(day.key) ?? [];
                return (
                  <div
                    key={day.key}
                    className={cn(
                      "min-h-[118px] border-b border-r border-outline-variant/70 p-1.5 last:border-r-0",
                      !day.inMonth && "bg-surface/70",
                      day.isToday && "bg-blue-50/50",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between px-0.5">
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full text-[11px] font-semibold",
                          day.isToday
                            ? "bg-primary text-white"
                            : day.inMonth
                              ? "text-on-surface"
                              : "text-on-surface-variant/50",
                        )}
                      >
                        {day.date.getDate()}
                      </span>
                      {events.length > 0 ? (
                        <span className="rounded-full bg-surface-container-low px-1.5 py-0.5 text-[9px] font-semibold text-on-surface-variant">
                          {events.length}
                        </span>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      {events.slice(0, 3).map((orden) => (
                        <Link
                          key={orden.id}
                          href={`/ordenes/${orden.id}`}
                          title={`${orden.numeroOt} · ${orden.cliente.nombreRazonSocial}`}
                          className={cn(
                            "block rounded-md px-1.5 py-1 text-[10px] font-medium leading-tight transition-colors",
                            eventClass[orden.estado] ?? "bg-slate-500 text-white",
                          )}
                        >
                          <span className="block truncate font-mono text-[9px] opacity-90">
                            {orden.numeroOt} | {orden.vehiculo.placa}
                          </span>
                          <span className="mt-0.5 block truncate">
                            {orden.detallesServicios.map((line) => line.servicio.nombre).join(" + ") ||
                              "Sin servicios"}
                          </span>
                        </Link>
                      ))}
                      {events.length > 3 ? (
                        <Link
                          href="/ordenes"
                          className="block rounded-md bg-surface-container-low px-1.5 py-1 text-[9px] font-semibold text-on-surface-variant hover:bg-surface-container"
                        >
                          +{events.length - 3} más
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
            <div>
              <h2 className="card-title">Ocupación de bahías</h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {activeBays} de {bahias.length} bahías con trabajo activo
              </p>
            </div>
            <Badge tone={activeBays === bahias.length ? "warning" : "success"} dot>
              {activeBays === bahias.length ? "Taller lleno" : "Con capacidad"}
            </Badge>
          </div>
          <div className="divide-y divide-outline-variant/70">
            {bahias.map((bahia) => {
              const estado = ESTADO_BAHIA[bahia.estado];
              const orden = bahia.ordenes[0];
              return (
                <div key={bahia.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-[11px] font-bold text-on-surface-variant">
                      {bahia.codigo}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-on-surface">{bahia.nombre}</p>
                      <p className="truncate text-[11px] text-on-surface-variant">{bahia.especialidad}</p>
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:justify-end">
                    {orden ? (
                      <Link href={`/ordenes/${orden.id}`} className="min-w-0 text-right group">
                        <p className="truncate text-xs font-medium text-on-surface group-hover:text-primary">
                          {orden.numeroOt} · {orden.vehiculo.placa}
                        </p>
                        <p className="truncate text-[10px] text-on-surface-variant">
                          {orden.cliente.nombreRazonSocial} · entrega {formatDate(orden.fechaEntregaEstimada)}
                        </p>
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                        <CircleDot className="size-3" /> Sin orden asignada
                      </span>
                    )}
                    <Badge tone={estado.tone}>{estado.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-outline-variant px-5 py-4">
            <h2 className="card-title">Resumen de {monthLabel.toLowerCase()}</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Importe comprometido: {money(monthSales)}
            </p>
          </div>
          <div className="space-y-3 p-5">
            {(
              [
                { key: "EN_ESPERA", label: "Pendientes", color: "bg-amber-500" },
                { key: "EN_PROCESO", label: "En proceso", color: "bg-blue-600" },
                { key: "FINALIZADA", label: "Finalizadas", color: "bg-emerald-600" },
                { key: "ENTREGADA", label: "Entregadas", color: "bg-slate-600" },
              ] as const
            ).map((item) => {
              const value = statusCounts[item.key];
              const pct = monthTotal ? Math.round((value / monthTotal) * 100) : 0;
              return (
                <div key={item.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-on-surface-variant">
                      <span className={cn("size-2 rounded-full", item.color)} /> {item.label}
                    </span>
                    <span className="font-semibold tabular-nums text-on-surface">
                      {value} <span className="text-[10px] font-normal text-on-surface-variant">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-low">
                    <div className={cn("h-full rounded-full", item.color)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-outline-variant px-5 py-4">
            <Link href={`/ordenes?estado=EN_PROCESO`} className="btn btn-secondary btn-sm w-full">
              Ver órdenes activas
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
