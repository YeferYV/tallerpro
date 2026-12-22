import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CircleDollarSign,
  Percent,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { KpiCard } from "@/components/ui/kpi-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PeriodTabs } from "@/components/ui/period-tabs";
import { PrintButton } from "@/components/ui/print-button";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { DatePicker } from "@/components/ui/date-picker";
import { CategoryBars, IncomeExpenseChart } from "@/components/ui/charts";
import {
  CATEGORIA_GASTO_LABEL,
  ESTADO_GASTO,
  ESTADO_ORDEN,
  MEDIO_PAGO_LABEL,
  formatDate,
  money,
  monthKey,
  monthLabel,
  num,
  percent,
  periodRange,
} from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Reportes financieros" };

type SearchParams = Promise<{
  periodo?: string;
  desde?: string;
  hasta?: string;
  tab?: string;
  q?: string;
}>;

const TABS = [
  { value: "resumen", label: "Resumen", icon: BarChart3 },
  { value: "ingresos", label: "Ingresos", icon: TrendingUp },
  { value: "egresos", label: "Egresos", icon: TrendingDown },
  { value: "rentabilidad", label: "Rentabilidad", icon: Percent },
] as const;

export default async function ReportesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const tab = TABS.some((item) => item.value === params.tab) ? params.tab! : "resumen";
  const { start, end, label } = periodRange(params.periodo, params.desde, params.hasta);
  const now = new Date();
  const seriesStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [ordenes, gastos, monthlyOrders, monthlyExpenses] = await Promise.all([
    prisma.ordenTrabajo.findMany({
      where: {
        fechaIngreso: { gte: start, lte: end },
        estado: { not: "ANULADA" },
      },
      orderBy: { fechaIngreso: "desc" },
      include: {
        cliente: true,
        vehiculo: true,
        detallesServicios: true,
        detallesItems: { include: { item: true } },
      },
    }),
    prisma.gastoSalida.findMany({
      where: { fecha: { gte: start, lte: end } },
      orderBy: { fecha: "desc" },
      include: { personal: true, orden: true },
    }),
    prisma.ordenTrabajo.findMany({
      where: { fechaIngreso: { gte: seriesStart } },
      select: { fechaIngreso: true, total: true, estado: true },
    }),
    prisma.gastoSalida.findMany({
      where: { fecha: { gte: seriesStart } },
      select: { fecha: true, monto: true },
    }),
  ]);

  const closedOrders = ordenes.filter(
    (orden) => orden.estado === "FINALIZADA" || orden.estado === "ENTREGADA",
  );
  const salesTotal = closedOrders.reduce((acc, orden) => acc + num(orden.total), 0);
  const salesBase = closedOrders.reduce((acc, orden) => acc + num(orden.subtotal), 0);
  const pendingBalance = closedOrders.reduce((acc, orden) => acc + num(orden.saldoPendiente), 0);
  const collected = salesTotal - pendingBalance;
  const expensesTotal = gastos.reduce((acc, gasto) => acc + num(gasto.monto), 0);
  const expensesPaid = gastos
    .filter((gasto) => gasto.estado === "PAGADO")
    .reduce((acc, gasto) => acc + num(gasto.monto), 0);
  const expensesPending = expensesTotal - expensesPaid;
  const fixedExpenses = gastos
    .filter((gasto) => gasto.tipo === "FIJO")
    .reduce((acc, gasto) => acc + num(gasto.monto), 0);
  const variableExpenses = expensesTotal - fixedExpenses;
  const salesMargin = salesTotal - expensesTotal;

  const profitability = closedOrders.map((orden) => {
    const sale = num(orden.subtotal);
    const itemCost = orden.detallesItems.reduce(
      (acc, line) => acc + line.cantidad * num(line.item.precioCosto),
      0,
    );
    const destajo = orden.detallesServicios.reduce((acc, line) => acc + num(line.montoDestajo), 0);
    const directCost = itemCost + destajo;
    const margin = sale - directCost;
    const marginPct = sale ? (margin / sale) * 100 : 0;
    return { orden, sale, itemCost, destajo, directCost, margin, marginPct };
  });

  const totalDirect = profitability.reduce((acc, row) => acc + row.directCost, 0);
  const totalMargin = salesBase - totalDirect;
  const avgMargin = salesBase ? (totalMargin / salesBase) * 100 : 0;

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      key: monthKey(date),
      label: monthLabel(date),
      ingresos: 0,
      egresos: 0,
      highlight: index === 5,
    };
  });
  const monthMap = new Map(months.map((month) => [month.key, month]));
  for (const orden of monthlyOrders) {
    if (orden.estado !== "FINALIZADA" && orden.estado !== "ENTREGADA") continue;
    const bucket = monthMap.get(monthKey(orden.fechaIngreso));
    if (bucket) bucket.ingresos += num(orden.total);
  }
  for (const gasto of monthlyExpenses) {
    const bucket = monthMap.get(monthKey(gasto.fecha));
    if (bucket) bucket.egresos += num(gasto.monto);
  }

  const categoryMap = new Map<string, number>();
  for (const gasto of gastos) {
    categoryMap.set(gasto.categoria, (categoryMap.get(gasto.categoria) ?? 0) + num(gasto.monto));
  }
  const categories = Array.from(categoryMap.entries())
    .map(([categoria, value]) => ({
      label: CATEGORIA_GASTO_LABEL[categoria] ?? categoria,
      value,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 7);

  const statusCounts = { EN_ESPERA: 0, EN_PROCESO: 0, FINALIZADA: 0, ENTREGADA: 0 } as Record<string, number>;
  for (const orden of ordenes) {
    if (orden.estado in statusCounts) statusCounts[orden.estado] += 1;
  }

  const q = params.q?.toLowerCase().trim();
  const filteredOrders = q
    ? closedOrders.filter(
        (orden) =>
          orden.numeroOt.toLowerCase().includes(q) ||
          orden.vehiculo.placa.toLowerCase().includes(q) ||
          orden.cliente.nombreRazonSocial.toLowerCase().includes(q),
      )
    : closedOrders;
  const filteredGastos = q
    ? gastos.filter(
        (gasto) =>
          gasto.codigoGasto.toLowerCase().includes(q) ||
          gasto.concepto.toLowerCase().includes(q) ||
          CATEGORIA_GASTO_LABEL[gasto.categoria]?.toLowerCase().includes(q),
      )
    : gastos;
  const filteredProfitability = q
    ? profitability.filter(
        (row) =>
          row.orden.numeroOt.toLowerCase().includes(q) ||
          row.orden.vehiculo.placa.toLowerCase().includes(q) ||
          row.orden.cliente.nombreRazonSocial.toLowerCase().includes(q),
      )
    : profitability;

  function tabHref(value: string) {
    const query = new URLSearchParams();
    for (const [key, val] of Object.entries(params as Record<string, string | undefined>)) {
      if (val && key !== "tab") query.set(key, val);
    }
    query.set("tab", value);
    return `/reportes?${query.toString()}`;
  }

  const kpiByTab = {
    resumen: [
      {
        label: "Ventas del periodo",
        value: money(salesTotal),
        helper: `${closedOrders.length} órdenes finalizadas o entregadas`,
        icon: <Banknote className="size-6" />,
        accent: "blue" as const,
      },
      {
        label: "Gastos del periodo",
        value: money(expensesTotal),
        helper: `${gastos.length} movimientos de salida`,
        icon: <Wallet className="size-6" />,
        accent: "amber" as const,
      },
      {
        label: "Resultado bruto",
        value: money(salesMargin),
        helper: salesMargin >= 0 ? "Ingresos menos egresos" : "Resultado negativo del periodo",
        icon: <TrendingUp className="size-6" />,
        accent: salesMargin >= 0 ? ("green" as const) : ("red" as const),
      },
      {
        label: "Margen operativo",
        value: `${percent(salesMargin, salesTotal)}%`,
        helper: `Sobre ventas de ${money(salesTotal)}`,
        icon: <Percent className="size-6" />,
        accent: "slate" as const,
      },
    ],
    ingresos: [
      {
        label: "Facturado (con IGV)",
        value: money(salesTotal),
        helper: "Órdenes finalizadas y entregadas",
        icon: <ReceiptText className="size-6" />,
        accent: "blue" as const,
      },
      {
        label: "Cobrado",
        value: money(collected),
        helper: "Incluye adelantos y pagos registrados",
        icon: <CircleDollarSign className="size-6" />,
        accent: "green" as const,
      },
      {
        label: "Saldo por cobrar",
        value: money(pendingBalance),
        helper: "Pendiente de pago del cliente",
        icon: <ArrowDownRight className="size-6" />,
        accent: "amber" as const,
      },
      {
        label: "Ticket promedio",
        value: money(closedOrders.length ? salesTotal / closedOrders.length : 0),
        helper: "Importe promedio por orden cerrada",
        icon: <BarChart3 className="size-6" />,
        accent: "slate" as const,
      },
    ],
    egresos: [
      {
        label: "Total egresos",
        value: money(expensesTotal),
        helper: "Salidas de caja del periodo",
        icon: <ArrowDownRight className="size-6" />,
        accent: "blue" as const,
      },
      {
        label: "Costos fijos",
        value: money(fixedExpenses),
        helper: "Alquiler, planilla y servicios",
        icon: <Wallet className="size-6" />,
        accent: "slate" as const,
      },
      {
        label: "Costos variables",
        value: money(variableExpenses),
        helper: "Compras, destajos y otros",
        icon: <TrendingDown className="size-6" />,
        accent: "amber" as const,
      },
      {
        label: "Pendiente de pago",
        value: money(expensesPending),
        helper: `${gastos.filter((gasto) => gasto.estado === "PENDIENTE").length} gastos por pagar`,
        icon: <ReceiptText className="size-6" />,
        accent: "red" as const,
      },
    ],
    rentabilidad: [
      {
        label: "Ventas netas",
        value: money(salesBase),
        helper: "Base facturable sin IGV",
        icon: <Banknote className="size-6" />,
        accent: "blue" as const,
      },
      {
        label: "Costos directos",
        value: money(totalDirect),
        helper: "Insumos + destajos de técnicos",
        icon: <ArrowDownRight className="size-6" />,
        accent: "red" as const,
      },
      {
        label: "Margen total",
        value: money(totalMargin),
        helper: "Ganancia neta directa",
        icon: <TrendingUp className="size-6" />,
        accent: totalMargin >= 0 ? ("green" as const) : ("red" as const),
      },
      {
        label: "Margen promedio",
        value: `${avgMargin.toFixed(1)}%`,
        helper: `Sobre ${closedOrders.length} órdenes finalizadas o entregadas`,
        icon: <Percent className="size-6" />,
        accent: "slate" as const,
      },
    ],
  };

  const kpis = kpiByTab[tab as keyof typeof kpiByTab];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reportes financieros"
        subtitle="Consulta los ingresos, egresos y resultados financieros del taller."
        actions={
          <>
            <PeriodTabs
              options={[
                { label: "Hoy", value: "hoy" },
                { label: "Esta semana", value: "semana" },
                { label: "Este mes", value: "mes" },
                { label: "Este año", value: "anio" },
                { label: "Personalizado", value: "personalizado" },
              ]}
            />
            <PrintButton label="Exportar PDF" />
          </>
        }
      />

      {params.periodo === "personalizado" ? (
        <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
          <input type="hidden" name="periodo" value="personalizado" />
          <input type="hidden" name="tab" value={tab} />
          <div>
            <label htmlFor="rep-desde" className="field-label">
              Desde
            </label>
            <DatePicker id="rep-desde" name="desde" defaultValue={params.desde} className="h-9 w-40" />
          </div>
          <div>
            <label htmlFor="rep-hasta" className="field-label">
              Hasta
            </label>
            <DatePicker id="rep-hasta" name="hasta" defaultValue={params.hasta} className="h-9 w-40" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Aplicar rango
          </button>
        </form>
      ) : null}

      <div className="card flex flex-wrap items-center gap-1 p-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.value;
          return (
            <Link
              key={item.value}
              href={tabHref(item.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-white shadow-sm"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
              )}
            >
              <Icon className="size-4" /> {item.label}
            </Link>
          );
        })}
        <span className="ml-auto px-3 text-xs text-on-surface-variant">
          Periodo: <strong className="font-semibold text-on-surface">{label}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      {tab === "resumen" ? (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
            <section className="card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="card-title">Ingresos vs. egresos</h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Evolución de los últimos 6 meses · solo órdenes finalizadas y entregadas (con IGV)
                </p>
              </div>
              <IncomeExpenseChart data={months} />
            </section>

            <section className="card p-5">
              <div className="mb-4">
                <h2 className="card-title">Egresos por categoría</h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">{label}</p>
              </div>
              {categories.length === 0 ? (
                <p className="py-10 text-center text-sm text-on-surface-variant">
                  Sin gastos en el periodo.
                </p>
              ) : (
                <CategoryBars data={categories} />
              )}
            </section>
          </div>

          <section className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="card-title">Órdenes por estado en el periodo</h2>
              <Link href="/ordenes" className="text-xs font-semibold text-primary hover:underline">
                Ver órdenes
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {(
                [
                  { key: "EN_ESPERA", label: "Pendientes", color: "bg-amber-50 text-amber-700" },
                  { key: "EN_PROCESO", label: "En proceso", color: "bg-blue-50 text-blue-700" },
                  { key: "FINALIZADA", label: "Finalizadas", color: "bg-emerald-50 text-emerald-700" },
                  { key: "ENTREGADA", label: "Entregadas", color: "bg-slate-100 text-slate-700" },
                ] as const
              ).map((item) => (
                <div key={item.key} className={cn("rounded-lg p-4", item.color)}>
                  <p className="text-xs font-medium">{item.label}</p>
                  <p className="mt-1 text-2xl font-bold leading-none">{statusCounts[item.key]}</p>
                  <p className="mt-1 text-[10px] opacity-80">
                    {percent(statusCounts[item.key], ordenes.length)}% del periodo
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {tab === "ingresos" ? (
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="card-title">Detalle de ingresos</h2>
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                {filteredOrders.length} órdenes
              </span>
            </div>
            <FilterForm className="lg:justify-end">
              <SearchField placeholder="Buscar por orden, placa o cliente…" defaultValue={params.q} />
            </FilterForm>
          </div>
          {filteredOrders.length === 0 ? (
            <EmptyState title="Sin ingresos" description="No hay órdenes que coincidan con el filtro." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Vehículo</th>
                    <th className="text-right">Subtotal</th>
                    <th className="text-right">IGV</th>
                    <th className="text-right">Total</th>
                    <th className="text-right">Saldo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((orden) => {
                    const estado = ESTADO_ORDEN[orden.estado];
                    return (
                      <tr key={orden.id}>
                        <td>
                          <Link
                            href={`/ordenes/${orden.id}`}
                            className="font-mono text-xs font-semibold text-primary hover:underline"
                          >
                            {orden.numeroOt}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap text-xs">{formatDate(orden.fechaIngreso)}</td>
                        <td className="max-w-[200px] truncate">{orden.cliente.nombreRazonSocial}</td>
                        <td>
                          <span className="inline-flex rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                            {orden.vehiculo.placa}
                          </span>
                        </td>
                        <td className="text-right tabular-nums">{money(orden.subtotal)}</td>
                        <td className="text-right tabular-nums text-on-surface-variant">{money(orden.igv)}</td>
                        <td className="text-right font-semibold tabular-nums">{money(orden.total)}</td>
                        <td
                          className={cn(
                            "text-right tabular-nums",
                            num(orden.saldoPendiente) > 0 ? "font-medium text-amber-700" : "text-emerald-700",
                          )}
                        >
                          {money(orden.saldoPendiente)}
                        </td>
                        <td>
                          <Badge tone={estado.tone} dot>
                            {estado.label}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 border-t border-outline-variant bg-surface/60 px-5 py-3 text-xs lg:grid-cols-4">
            <span className="text-on-surface-variant">
              Facturado: <strong className="text-on-surface">{money(salesTotal)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Cobrado: <strong className="text-emerald-700">{money(collected)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Por cobrar: <strong className="text-amber-700">{money(pendingBalance)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Ticket promedio: <strong className="text-on-surface">{money(closedOrders.length ? salesTotal / closedOrders.length : 0)}</strong>
            </span>
          </div>
        </section>
      ) : null}

      {tab === "egresos" ? (
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="card-title">Detalle de egresos</h2>
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                {filteredGastos.length} movimientos
              </span>
            </div>
            <FilterForm className="lg:justify-end">
              <SearchField placeholder="Buscar por concepto, código o categoría…" defaultValue={params.q} />
            </FilterForm>
          </div>
          {filteredGastos.length === 0 ? (
            <EmptyState title="Sin egresos" description="No hay gastos que coincidan con el filtro." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Concepto</th>
                    <th>Categoría</th>
                    <th>Tipo</th>
                    <th>Medio de pago</th>
                    <th>Estado</th>
                    <th className="text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGastos.map((gasto) => {
                    const estado = ESTADO_GASTO[gasto.estado];
                    return (
                      <tr key={gasto.id}>
                        <td className="font-mono text-xs">{gasto.codigoGasto}</td>
                        <td className="whitespace-nowrap text-xs">{formatDate(gasto.fecha)}</td>
                        <td className="max-w-[280px] truncate font-medium">{gasto.concepto}</td>
                        <td className="text-xs text-on-surface-variant">
                          {CATEGORIA_GASTO_LABEL[gasto.categoria]}
                        </td>
                        <td className="text-xs">{gasto.tipo === "FIJO" ? "Fijo" : "Variable"}</td>
                        <td className="whitespace-nowrap text-xs text-on-surface-variant">
                          {MEDIO_PAGO_LABEL[gasto.medioPago]}
                        </td>
                        <td>
                          <Badge tone={estado.tone}>{estado.label}</Badge>
                        </td>
                        <td className="text-right font-semibold tabular-nums">{money(gasto.monto)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 border-t border-outline-variant bg-surface/60 px-5 py-3 text-xs lg:grid-cols-4">
            <span className="text-on-surface-variant">
              Total: <strong className="text-on-surface">{money(expensesTotal)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Fijos: <strong className="text-on-surface">{money(fixedExpenses)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Variables: <strong className="text-on-surface">{money(variableExpenses)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Pendientes: <strong className="text-amber-700">{money(expensesPending)}</strong>
            </span>
          </div>
        </section>
      ) : null}

      {tab === "rentabilidad" ? (
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="card-title">Rentabilidad por orden de trabajo</h2>
                <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                  {filteredProfitability.length} órdenes
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-on-surface-variant">
                Costos directos = costo de insumos + destajo del técnico. Importes sin IGV.
              </p>
            </div>
            <FilterForm className="lg:justify-end">
              <SearchField placeholder="Buscar por placa, cliente u orden…" defaultValue={params.q} />
            </FilterForm>
          </div>
          {filteredProfitability.length === 0 ? (
            <EmptyState title="Sin datos de rentabilidad" description="No hay órdenes que coincidan con el filtro." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Placa</th>
                    <th>Cliente</th>
                    <th className="text-right">Venta neta</th>
                    <th className="text-right">Insumos</th>
                    <th className="text-right">Destajo</th>
                    <th className="text-right">Costo directo</th>
                    <th className="text-right">Margen</th>
                    <th className="text-right">% margen</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredProfitability.map((row) => (
                    <tr key={row.orden.id}>
                      <td>
                        <Link
                          href={`/ordenes/${row.orden.id}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {row.orden.numeroOt}
                        </Link>
                      </td>
                      <td>
                        <span className="inline-flex rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                          {row.orden.vehiculo.placa}
                        </span>
                      </td>
                      <td className="max-w-[190px] truncate">{row.orden.cliente.nombreRazonSocial}</td>
                      <td className="text-right font-medium tabular-nums">{money(row.sale)}</td>
                      <td className="text-right tabular-nums text-on-surface-variant">{money(row.itemCost)}</td>
                      <td className="text-right tabular-nums text-on-surface-variant">{money(row.destajo)}</td>
                      <td className="text-right font-medium tabular-nums text-red-600">
                        {money(row.directCost)}
                      </td>
                      <td
                        className={cn(
                          "text-right font-semibold tabular-nums",
                          row.margin >= 0 ? "text-emerald-700" : "text-red-600",
                        )}
                      >
                        {money(row.margin)}
                      </td>
                      <td className="text-right">
                        <Badge
                          tone={row.marginPct >= 30 ? "success" : row.marginPct >= 15 ? "warning" : "danger"}
                        >
                          {row.marginPct.toFixed(1)}%
                        </Badge>
                      </td>
                      <td>
                        <Link
                          href={`/ordenes/${row.orden.id}`}
                          className="btn-icon ml-auto"
                          aria-label={`Ver ${row.orden.numeroOt}`}
                        >
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 border-t border-outline-variant bg-surface/60 px-5 py-3 text-xs lg:grid-cols-4">
            <span className="text-on-surface-variant">
              Ventas netas: <strong className="text-on-surface">{money(salesBase)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Costos directos: <strong className="text-red-600">{money(totalDirect)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Margen total: <strong className="text-emerald-700">{money(totalMargin)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Margen promedio: <strong className="text-on-surface">{avgMargin.toFixed(1)}%</strong>
            </span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
