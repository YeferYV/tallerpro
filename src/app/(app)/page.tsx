import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PackageX,
  Plus,
  ReceiptText,
  Wallet,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { KpiCard } from "@/components/ui/kpi-card";
import { Badge } from "@/components/ui/badge";
import { PeriodTabs } from "@/components/ui/period-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { DatePicker } from "@/components/ui/date-picker";
import {
  ESTADO_BAHIA,
  ESTADO_ORDEN,
  formatDate,
  formatDateLong,
  money,
  num,
  percent,
  periodRange,
} from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Dashboard" };

type SearchParams = Promise<{ periodo?: string; desde?: string; hasta?: string }>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { start, end, label } = periodRange(params.periodo, params.desde, params.hasta);
  const wherePeriod = { fechaIngreso: { gte: start, lte: end } };

  const [
    ordersInPeriod,
    sales,
    expenses,
    openBalance,
    statusGroups,
    recentOrders,
    bays,
    lowStock,
    overdueCount,
    pendingDestajo,
    pendingQuotes,
  ] = await Promise.all([
    prisma.ordenTrabajo.count({ where: { ...wherePeriod, estado: { not: "ANULADA" } } }),
    prisma.ordenTrabajo.aggregate({
      where: { ...wherePeriod, estado: { not: "ANULADA" } },
      _sum: { total: true },
    }),
    prisma.gastoSalida.aggregate({
      where: { fecha: { gte: start, lte: end } },
      _sum: { monto: true },
    }),
    prisma.ordenTrabajo.aggregate({
      where: { estado: { in: ["EN_PROCESO", "EN_ESPERA", "FINALIZADA"] } },
      _sum: { saldoPendiente: true },
    }),
    prisma.ordenTrabajo.groupBy({
      by: ["estado"],
      where: { ...wherePeriod, estado: { not: "ANULADA" } },
      _count: { _all: true },
    }),
    prisma.ordenTrabajo.findMany({
      where: { estado: { not: "ANULADA" } },
      orderBy: { fechaIngreso: "desc" },
      take: 7,
      include: {
        cliente: true,
        vehiculo: true,
        detallesServicios: { include: { servicio: true } },
        bahia: true,
      },
    }),
    prisma.bahiaTrabajo.findMany({
      orderBy: { id: "asc" },
      include: {
        ordenes: {
          where: { estado: { in: ["EN_PROCESO", "EN_ESPERA"] } },
          include: { vehiculo: true, cliente: true },
          orderBy: { fechaEntregaEstimada: "asc" },
          take: 1,
        },
      },
    }),
    prisma.almacenInventario.findMany({
      where: { stockActual: { lte: prisma.almacenInventario.fields.stockMinimo } },
      orderBy: { stockActual: "asc" },
      take: 5,
    }),
    prisma.ordenTrabajo.count({
      where: {
        estado: { in: ["EN_PROCESO", "EN_ESPERA"] },
        fechaEntregaEstimada: { lt: new Date() },
      },
    }),
    prisma.ordenDetalleServicio.count({
      where: {
        destajoLiquidado: false,
        orden: { estado: { in: ["FINALIZADA", "ENTREGADA"] } },
      },
    }),
    prisma.cotizacion.count({ where: { estado: "AUTORIZADA" } }),
  ]);

  const statusCounts = { EN_ESPERA: 0, EN_PROCESO: 0, FINALIZADA: 0, ENTREGADA: 0 };
  for (const group of statusGroups) {
    if (group.estado in statusCounts) {
      statusCounts[group.estado as keyof typeof statusCounts] = group._count._all;
    }
  }
  const totalForBar = Object.values(statusCounts).reduce((acc, value) => acc + value, 0);
  const salesTotal = num(sales._sum.total);
  const expensesTotal = num(expenses._sum.monto);
  const margin = salesTotal - expensesTotal;

  const statusTiles = [
    {
      key: "EN_ESPERA",
      label: "Pendiente",
      color: "bg-amber-500",
      soft: "bg-amber-50",
      text: "text-amber-700",
      icon: Clock3,
    },
    {
      key: "EN_PROCESO",
      label: "En proceso",
      color: "bg-blue-600",
      soft: "bg-blue-50",
      text: "text-blue-700",
      icon: Wrench,
    },
    {
      key: "FINALIZADA",
      label: "Finalizada",
      color: "bg-emerald-600",
      soft: "bg-emerald-50",
      text: "text-emerald-700",
      icon: CheckCircle2,
    },
    {
      key: "ENTREGADA",
      label: "Entregada",
      color: "bg-slate-500",
      soft: "bg-slate-100",
      text: "text-slate-600",
      icon: CarFront,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Panel operativo"
        title="Panel de Control"
        subtitle={`Resumen de ${label.toLowerCase()} · ${formatDateLong(new Date())}`}
        actions={
          <>
            <PeriodTabs
              options={[
                { label: "Hoy", value: "hoy" },
                { label: "Esta semana", value: "semana" },
                { label: "Este mes", value: "mes" },
                { label: "Personalizado", value: "personalizado" },
              ]}
            />
            <Link href="/cotizaciones?nueva=1" className="btn btn-secondary">
              <Plus className="size-4" /> Nueva cotización
            </Link>
            <Link href="/ordenes?nueva=1" className="btn btn-primary">
              <Plus className="size-4" /> Nueva orden
            </Link>
          </>
        }
      />

      {params.periodo === "personalizado" ? (
        <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
          <input type="hidden" name="periodo" value="personalizado" />
          <div>
            <label htmlFor="desde" className="field-label">
              Desde
            </label>
            <DatePicker id="desde" name="desde" defaultValue={params.desde} className="h-9 w-40" />
          </div>
          <div>
            <label htmlFor="hasta" className="field-label">
              Hasta
            </label>
            <DatePicker id="hasta" name="hasta" defaultValue={params.hasta} className="h-9 w-40" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Aplicar rango
          </button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Órdenes generadas"
          value={ordersInPeriod}
          helper="Vehículos registrados en el periodo"
          icon={<ClipboardList className="size-6" />}
          accent="blue"
        />
        <KpiCard
          label="Ventas del periodo"
          value={money(salesTotal)}
          helper="Importe de órdenes generadas"
          icon={<Banknote className="size-6" />}
          accent="green"
        />
        <KpiCard
          label="Gastos del periodo"
          value={money(expensesTotal)}
          helper={`Resultado bruto: ${money(margin)}`}
          icon={<Wallet className="size-6" />}
          accent="amber"
        />
        <KpiCard
          label="Saldo por cobrar"
          value={money(num(openBalance._sum.saldoPendiente))}
          helper="Órdenes activas y finalizadas"
          icon={<ReceiptText className="size-6" />}
          accent="slate"
        />
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="card-title">Estado de las órdenes de trabajo</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Distribución operativa del periodo · Total: {totalForBar} órdenes
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">
            <span className="size-1.5 rounded-full bg-emerald-500" /> En vivo
          </span>
        </div>

        <div className="my-5 flex h-3 w-full overflow-hidden rounded-full bg-surface-container-low">
          {statusTiles.map((tile) => {
            const value = statusCounts[tile.key];
            const width = percent(value, totalForBar);
            return width > 0 ? (
              <div
                key={tile.key}
                className={cn("h-full transition-all duration-300", tile.color)}
                style={{ width: `${width}%` }}
                title={`${tile.label}: ${value} (${width}%)`}
              />
            ) : null;
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statusTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <div key={tile.key} className={cn("flex items-center justify-between rounded-lg p-3.5", tile.soft)}>
                <div className="flex items-center gap-3">
                  <span className={cn("size-2.5 rounded-full", tile.color)} />
                  <div>
                    <p className={cn("text-xs font-medium", tile.text)}>{tile.label}</p>
                    <p className="text-lg font-semibold leading-tight text-on-surface">{statusCounts[tile.key]}</p>
                  </div>
                </div>
                <Icon className={cn("size-5", tile.text)} />
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-outline-variant px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <h2 className="card-title">Órdenes de trabajo recientes</h2>
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                {ordersInPeriod} en el periodo
              </span>
            </div>
            <Link href="/ordenes" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Ver todas <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-5" />}
              title="Sin órdenes en este periodo"
              description="Genera una nueva orden de trabajo para comenzar a operar."
              action={
                <Link href="/ordenes?nueva=1" className="btn btn-primary btn-sm">
                  <Plus className="size-4" /> Nueva orden
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>N.º de orden</th>
                    <th>Placa</th>
                    <th>Cliente</th>
                    <th>Servicio</th>
                    <th>Entrega est.</th>
                    <th>Estado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((orden) => {
                    const estado = ESTADO_ORDEN[orden.estado];
                    const overdue =
                      ["EN_PROCESO", "EN_ESPERA"].includes(orden.estado) &&
                      orden.fechaEntregaEstimada < new Date();
                    const service =
                      orden.detallesServicios.map((line) => line.servicio.nombre).join(" + ") || "Sin servicios";
                    return (
                      <tr key={orden.id}>
                        <td>
                          <Link href={`/ordenes/${orden.id}`} className="font-semibold text-primary hover:underline">
                            {orden.numeroOt}
                          </Link>
                        </td>
                        <td>
                          <span className="inline-flex rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                            {orden.vehiculo.placa}
                          </span>
                        </td>
                        <td className="max-w-[190px] truncate">{orden.cliente.nombreRazonSocial}</td>
                        <td className="max-w-[220px] truncate text-on-surface-variant">{service}</td>
                        <td>
                          <span className={cn(overdue && "font-medium text-danger")}>
                            {formatDate(orden.fechaEntregaEstimada)}
                          </span>
                          {overdue ? (
                            <span className="mt-0.5 block text-[10px] font-medium text-danger">Vencida</span>
                          ) : null}
                        </td>
                        <td>
                          <Badge tone={estado.tone} dot>
                            {estado.label}
                          </Badge>
                        </td>
                        <td>
                          <Link
                            href={`/ordenes/${orden.id}`}
                            className="btn-icon ml-auto"
                            aria-label={`Ver ${orden.numeroOt}`}
                          >
                            <ArrowRight className="size-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="card-title">Ocupación de bahías</h2>
              <Link href="/programacion" className="text-xs font-semibold text-primary hover:underline">
                Programación
              </Link>
            </div>
            <div className="space-y-2.5">
              {bays.map((bahia) => {
                const estado = ESTADO_BAHIA[bahia.estado];
                const orden = bahia.ordenes[0];
                return (
                  <div key={bahia.id} className="flex items-start gap-3 rounded-lg border border-outline-variant/70 p-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-[11px] font-bold text-on-surface-variant">
                      {bahia.codigo}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-on-surface">{bahia.nombre}</p>
                        <Badge tone={estado.tone}>{estado.label}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-on-surface-variant">
                        {orden ? `${orden.numeroOt} · ${orden.vehiculo.placa}` : "Sin orden asignada"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="card-title mb-4">Requieren atención</h2>
            <div className="space-y-2.5 text-sm">
              <Link href="/ordenes?estado=EN_PROCESO&vencidas=1" className="flex items-center gap-2.5 rounded-lg bg-red-50 px-3 py-2.5 text-red-800 transition-colors hover:bg-red-100">
                <AlertTriangle className="size-4 shrink-0" />
                <span className="flex-1 text-xs font-medium">{overdueCount} órdenes vencidas</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link href="/almacen?bajo=1" className="flex items-center gap-2.5 rounded-lg bg-amber-50 px-3 py-2.5 text-amber-800 transition-colors hover:bg-amber-100">
                <PackageX className="size-4 shrink-0" />
                <span className="flex-1 text-xs font-medium">{lowStock.length} materiales bajo stock mínimo</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link href="/salidas" className="flex items-center gap-2.5 rounded-lg bg-sky-50 px-3 py-2.5 text-sky-800 transition-colors hover:bg-sky-100">
                <Wallet className="size-4 shrink-0" />
                <span className="flex-1 text-xs font-medium">{pendingDestajo} destajos pendientes de pago</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link href="/cotizaciones?estado=AUTORIZADA" className="flex items-center gap-2.5 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-800 transition-colors hover:bg-emerald-100">
                <CalendarClock className="size-4 shrink-0" />
                <span className="flex-1 text-xs font-medium">{pendingQuotes} cotizaciones listas para OT</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
