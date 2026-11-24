import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  ArrowDownRight,
  CheckCircle2,
  Clock3,
  HandCoins,
  SearchX,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { PeriodTabs } from "@/components/ui/period-tabs";
import { KpiCard } from "@/components/ui/kpi-card";
import { CategoryBars } from "@/components/ui/charts";
import { GastoFormModal, PagarDestajoModal } from "@/components/forms/gasto-form";
import { GastoEstadoToggle } from "@/components/forms/gasto-estado-toggle";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteGasto } from "@/lib/actions/gastos";
import {
  CATEGORIA_GASTO_LABEL,
  ESTADO_GASTO,
  MEDIO_PAGO_LABEL,
  formatDate,
  money,
  num,
  periodRange,
} from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Salidas y gastos" };

type SearchParams = Promise<{
  q?: string;
  categoria?: string;
  estado?: string;
  periodo?: string;
  desde?: string;
  hasta?: string;
}>;

const CATEGORIAS = Object.keys(CATEGORIA_GASTO_LABEL);

export default async function SalidasPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { start, end, label } = periodRange(params.periodo, params.desde, params.hasta);

  const where: Prisma.GastoSalidaWhereInput = { fecha: { gte: start, lte: end } };
  if (params.q) {
    where.OR = [
      { concepto: { contains: params.q, mode: "insensitive" } },
      { codigoGasto: { contains: params.q, mode: "insensitive" } },
      { observaciones: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.categoria) where.categoria = params.categoria as Prisma.GastoSalidaWhereInput["categoria"];
  if (params.estado === "PAGADO" || params.estado === "PENDIENTE") where.estado = params.estado;

  const periodWhere: Prisma.GastoSalidaWhereInput = { fecha: { gte: start, lte: end } };

  const [
    gastos,
    totalAgg,
    paidAgg,
    pendingAgg,
    countAgg,
    categoryGroups,
    personal,
    ordenes,
    destajoGroups,
  ] = await Promise.all([
    prisma.gastoSalida.findMany({
      where,
      orderBy: [{ fecha: "desc" }, { codigoGasto: "desc" }],
      include: { personal: true, orden: { include: { cliente: true } } },
    }),
    prisma.gastoSalida.aggregate({ where: periodWhere, _sum: { monto: true } }),
    prisma.gastoSalida.aggregate({
      where: { ...periodWhere, estado: "PAGADO" },
      _sum: { monto: true },
    }),
    prisma.gastoSalida.aggregate({
      where: { ...periodWhere, estado: "PENDIENTE" },
      _sum: { monto: true },
    }),
    prisma.gastoSalida.count({ where: periodWhere }),
    prisma.gastoSalida.groupBy({
      by: ["categoria"],
      where: periodWhere,
      _sum: { monto: true },
    }),
    prisma.personal.findMany({ where: { activo: true }, orderBy: { apellidos: "asc" } }),
    prisma.ordenTrabajo.findMany({
      where: { estado: { not: "ANULADA" } },
      orderBy: { fechaIngreso: "desc" },
      take: 40,
      include: { cliente: true },
    }),
    prisma.ordenDetalleServicio.groupBy({
      by: ["personalId"],
      where: {
        destajoLiquidado: false,
        orden: { estado: { in: ["FINALIZADA", "ENTREGADA"] } },
      },
      _sum: { montoDestajo: true },
      _count: { _all: true },
    }),
  ]);

  const personalMap = new Map(
    personal.map((persona) => [persona.id, `${persona.nombres} ${persona.apellidos}`]),
  );
  const pendientes = destajoGroups
    .map((group) => ({
      id: group.personalId,
      nombre: personalMap.get(group.personalId) ?? "Colaborador",
      total: num(group._sum.montoDestajo),
      cantidad: group._count._all,
    }))
    .filter((group) => group.total > 0)
    .sort((a, b) => b.total - a.total);
  const destajoTotal = pendientes.reduce((acc, item) => acc + item.total, 0);

  const categorias = categoryGroups
    .map((group) => ({
      label: CATEGORIA_GASTO_LABEL[group.categoria] ?? group.categoria,
      value: num(group._sum.monto),
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

 const totalPeriodo = num(totalAgg._sum.monto);
  const pagado = num(paidAgg._sum.monto);
  const pendiente = num(pendingAgg._sum.monto);

  const personalOptions = personal.map((persona) => ({
    id: persona.id,
    nombre: `${persona.nombres} ${persona.apellidos}`,
  }));
  const ordenOptions = ordenes.map((orden) => ({
    id: orden.id,
    numeroOt: orden.numeroOt,
    cliente: orden.cliente.nombreRazonSocial,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salidas y gastos"
        subtitle="Registra las salidas de caja, controla los pagos y liquida los destajos del personal."
        actions={
          <>
            <PagarDestajoModal pendientes={pendientes} />
            <GastoFormModal personal={personalOptions} ordenes={ordenOptions} />
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodTabs
          options={[
            { label: "Hoy", value: "hoy" },
            { label: "Esta semana", value: "semana" },
            { label: "Este mes", value: "mes" },
            { label: "Este año", value: "anio" },
            { label: "Personalizado", value: "personalizado" },
          ]}
        />
        <p className="text-xs text-on-surface-variant">
          Mostrando <strong className="font-semibold text-on-surface">{label}</strong> · {countAgg} gastos
          registrados
        </p>
      </div>

      {params.periodo === "personalizado" ? (
        <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
          <input type="hidden" name="periodo" value="personalizado" />
          <div>
            <label htmlFor="desde" className="field-label">
              Desde
            </label>
            <input id="desde" name="desde" type="date" defaultValue={params.desde} className="input h-9 w-40" />
          </div>
          <div>
            <label htmlFor="hasta" className="field-label">
              Hasta
            </label>
            <input id="hasta" name="hasta" type="date" defaultValue={params.hasta} className="input h-9 w-40" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Aplicar rango
          </button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Gastos del periodo"
          value={money(totalPeriodo)}
          helper={`${countAgg} movimientos de salida`}
          icon={<ArrowDownRight className="size-6" />}
          accent="blue"
        />
        <KpiCard
          label="Pagado"
          value={money(pagado)}
          helper="Egresos ya desembolsados"
          icon={<CheckCircle2 className="size-6" />}
          accent="green"
        />
        <KpiCard
          label="Por pagar"
          value={money(pendiente)}
          helper="Obligaciones pendientes"
          icon={<Clock3 className="size-6" />}
          accent="amber"
        />
        <KpiCard
          label="Destajos por liquidar"
          value={money(destajoTotal)}
          helper={`${pendientes.length} colaborador(es) con saldo`}
          icon={<HandCoins className="size-6" />}
          accent="red"
        />
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="card-title">Movimientos de salida</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {gastos.length} {gastos.length === 1 ? "resultado" : "resultados"}
            </span>
          </div>
          <FilterForm className="xl:justify-end">
            <SearchField placeholder="Buscar por concepto o código…" />
            <select name="categoria" defaultValue={params.categoria ?? ""} className="select h-9 w-48 text-sm">
              <option value="">Todas las categorías</option>
              {CATEGORIAS.map((categoria) => (
                <option key={categoria} value={categoria}>
                  {CATEGORIA_GASTO_LABEL[categoria]}
                </option>
              ))}
            </select>
            <select name="estado" defaultValue={params.estado ?? ""} className="select h-9 w-36 text-sm">
              <option value="">Todos los estados</option>
              <option value="PAGADO">Pagados</option>
              <option value="PENDIENTE">Pendientes</option>
            </select>
          </FilterForm>
        </div>

        {gastos.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin gastos en el periodo"
            description="Ajusta los filtros o registra una nueva salida de caja."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Concepto</th>
                  <th>Categoría</th>
                  <th>Tipo</th>
                  <th>Relacionado</th>
                  <th>Medio de pago</th>
                  <th>Estado</th>
                  <th className="text-right">Monto</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {gastos.map((gasto) => (
                  <tr key={gasto.id}>
                    <td className="whitespace-nowrap text-xs">
                      <p>{formatDate(gasto.fecha)}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-on-surface-variant">{gasto.codigoGasto}</p>
                    </td>
                    <td className="max-w-[280px]">
                      <p className="truncate font-medium">{gasto.concepto}</p>
                      {gasto.observaciones ? (
                        <p className="mt-0.5 truncate text-[11px] text-on-surface-variant">
                          {gasto.observaciones}
                        </p>
                      ) : null}
                    </td>
                    <td>
                      <Badge
                        tone={gasto.categoria === "PAGO_PERSONAL_DESTAJO" ? "info" : "neutral"}
                        className="whitespace-normal text-left"
                      >
                        {CATEGORIA_GASTO_LABEL[gasto.categoria]}
                      </Badge>
                    </td>
                    <td className="text-xs text-on-surface-variant">
                      {gasto.tipo === "FIJO" ? "Fijo" : "Variable"}
                    </td>
                    <td className="max-w-[190px] text-xs">
                      {gasto.orden ? (
                        <Link
                          href={`/ordenes/${gasto.orden.id}`}
                          className="font-mono font-medium text-primary hover:underline"
                        >
                          {gasto.orden.numeroOt}
                        </Link>
                      ) : gasto.personal ? (
                        <span className="text-on-surface-variant">
                          {gasto.personal.nombres} {gasto.personal.apellidos}
                        </span>
                      ) : (
                        <span className="text-on-surface-variant">Gasto general</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-on-surface-variant">
                      {MEDIO_PAGO_LABEL[gasto.medioPago]}
                    </td>
                    <td>
                      <GastoEstadoToggle gastoId={gasto.id} estado={gasto.estado} />
                    </td>
                    <td className="whitespace-nowrap text-right font-semibold tabular-nums">
                      <span className={cn(gasto.estado === "PENDIENTE" && "text-amber-700")}>
                        {money(gasto.monto)}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <DeleteButton
                          action={deleteGasto.bind(null, gasto.id)}
                          entity={`el gasto ${gasto.codigoGasto}`}
                          iconOnly
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant px-5 py-3 text-xs text-on-surface-variant">
          <span>Total del periodo: {money(totalPeriodo)}</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500" /> {ESTADO_GASTO.PAGADO.label}:{" "}
            {money(pagado)}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="card-title">Distribución por categoría</h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">Egresos de {label.toLowerCase()}</p>
            </div>
            <Wallet className="size-5 text-on-surface-variant" />
          </div>
          {categorias.length === 0 ? (
            <p className="py-8 text-center text-sm text-on-surface-variant">
              Sin gastos registrados en el periodo.
            </p>
          ) : (
            <CategoryBars data={categorias.slice(0, 8)} />
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
            <div>
              <h2 className="card-title">Destajos pendientes de liquidación</h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Órdenes finalizadas o entregadas con destajo sin pagar
              </p>
            </div>
            <Badge tone={pendientes.length ? "warning" : "success"} dot>
              {pendientes.length ? `${pendientes.length} pendientes` : "Al día"}
            </Badge>
          </div>
          {pendientes.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-on-surface-variant">
              No hay destajos pendientes de liquidación.
            </p>
          ) : (
            <div className="divide-y divide-outline-variant/70">
              {pendientes.map((persona) => (
                <div key={persona.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{persona.nombre}</p>
                    <p className="text-[11px] text-on-surface-variant">
                      {persona.cantidad} servicio(s) por liquidar
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{money(persona.total)}</p>
                    <Link href="/personal" className="text-[10px] font-medium text-primary hover:underline">
                      Ver personal
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
