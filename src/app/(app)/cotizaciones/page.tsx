import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  ArrowRightLeft,
  CalendarClock,
  FileText,
  Plus,
  SearchX,
  ThumbsUp,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { CotizacionFormModal } from "@/components/forms/quote-form";
import { CotizacionActions } from "@/components/forms/quote-actions";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteCotizacion } from "@/lib/actions/cotizaciones";
import { ESTADO_COTIZACION, formatDate, money, num, toDateInput } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Cotizaciones" };

type SearchParams = Promise<{ q?: string; estado?: string; nueva?: string }>;

const ESTADOS = ["BORRADOR", "AUTORIZADA", "RECHAZADA", "CONVERTIDA_A_OT"] as const;

export default async function CotizacionesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.CotizacionWhereInput = {};

  if (params.q) {
    where.OR = [
      { codigo: { contains: params.q } },
      { cliente: { nombreRazonSocial: { contains: params.q } } },
      { cliente: { numeroDocumento: { contains: params.q } } },
      { vehiculo: { placa: { contains: params.q } } },
    ];
  }
  if (params.estado && ESTADOS.includes(params.estado as (typeof ESTADOS)[number])) {
    where.estado = params.estado as (typeof ESTADOS)[number];
  }

  const [cotizaciones, total, autorizadas, convertidas, valorAutorizado, clientes, servicios, items, empresa] =
    await Promise.all([
      prisma.cotizacion.findMany({
        where,
        orderBy: { fechaEmision: "desc" },
        include: {
          cliente: true,
          vehiculo: true,
          detalles: { include: { servicio: true, item: true } },
          orden: { select: { id: true, numeroOt: true } },
        },
      }),
      prisma.cotizacion.count(),
      prisma.cotizacion.count({ where: { estado: "AUTORIZADA" } }),
      prisma.cotizacion.count({ where: { estado: "CONVERTIDA_A_OT" } }),
      prisma.cotizacion.aggregate({
        where: { estado: { in: ["AUTORIZADA", "CONVERTIDA_A_OT"] } },
        _sum: { total: true },
      }),
      prisma.cliente.findMany({
        orderBy: { nombreRazonSocial: "asc" },
        include: { vehiculos: { orderBy: { placa: "asc" } } },
      }),
      prisma.servicioCatalogo.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
      prisma.almacenInventario.findMany({ orderBy: { descripcion: "asc" } }),
      prisma.configuracionEmpresa.findUnique({ where: { id: 1 } }),
    ]);

  const clienteOptions = clientes.map((cliente) => ({
    id: cliente.id,
    nombre: cliente.nombreRazonSocial,
    documento: cliente.numeroDocumento,
    tipoDocumento: cliente.tipoDocumento,
    telefono: cliente.telefono,
    email: cliente.email,
    direccion: cliente.direccion,
    vehiculos: cliente.vehiculos.map((vehiculo) => ({
      id: vehiculo.id,
      placa: vehiculo.placa,
      marca: vehiculo.marca,
      modelo: vehiculo.modelo,
      anio: vehiculo.anioFabricacion,
    })),
  }));

  const empresaData = empresa
    ? {
        razonSocial: empresa.razonSocial,
        ruc: empresa.ruc,
        telefono: empresa.telefono,
        email: empresa.email,
        direccion: empresa.direccion,
        logoUrl: empresa.logoUrl,
        igvPorcentaje: num(empresa.igvPorcentaje),
        moneda: empresa.moneda,
      }
    : null;

  const kpis = [
    {
      label: "Cotizaciones",
      value: total,
      helper: "Proformas registradas en el sistema",
      icon: FileText,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Listas para OT",
      value: autorizadas,
      helper: "Aprobadas por el cliente",
      icon: ThumbsUp,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Convertidas",
      value: convertidas,
      helper: "Ya generaron una orden de trabajo",
      icon: ArrowRightLeft,
      accent: "bg-sky-50 text-sky-600",
    },
    {
      label: "Valor aprobado",
      value: money(num(valorAutorizado._sum.total)),
      helper: "Autorizadas y convertidas (con IGV)",
      icon: Wallet,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cotizaciones"
        subtitle="Prepara proformas, registra la aprobación del cliente y conviértelas en órdenes de trabajo."
        actions={
          <CotizacionFormModal
            clientes={clienteOptions}
            empresa={empresaData}
            servicios={servicios.map((servicio) => ({
              id: servicio.id,
              codigo: servicio.codigo,
              nombre: servicio.nombre,
              precioBase: num(servicio.precioBase),
            }))}
            items={items.map((item) => ({
              id: item.id,
              codigoSku: item.codigoSku,
              descripcion: item.descripcion,
              precioVenta: num(item.precioVenta),
              unidadMedida: item.unidadMedida,
            }))}
            defaultOpen={params.nueva === "1"}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", stat.accent)}>
              <stat.icon className="size-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-on-surface-variant">{stat.label}</p>
              <p className="truncate text-lg font-semibold leading-tight">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="card-title">Lista de cotizaciones</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {cotizaciones.length} {cotizaciones.length === 1 ? "resultado" : "resultados"}
            </span>
          </div>
          <FilterForm className="xl:justify-end">
            <SearchField placeholder="Buscar por código, cliente, DNI/RUC/pasaporte o placa…" />
            <select name="estado" defaultValue={params.estado ?? ""} className="select h-9 w-48 text-sm">
              <option value="">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {ESTADO_COTIZACION[estado].label}
                </option>
              ))}
            </select>
          </FilterForm>
        </div>

        {cotizaciones.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin cotizaciones"
            description="Ajusta los filtros o prepara una nueva proforma para tu cliente."
            action={
              <Link href="/cotizaciones?nueva=1" className="btn btn-primary btn-sm">
                <Plus className="size-4" /> Nueva cotización
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cotización</th>
                  <th>Cliente</th>
                  <th>Vehículo</th>
                  <th>Vigencia</th>
                  <th className="text-right">Total</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cotizaciones.map((cotizacion) => {
                  const estado = ESTADO_COTIZACION[cotizacion.estado];
                  return (
                    <tr key={cotizacion.id}>
                      <td className="align-top">
                        <Link
                          href={`/cotizaciones?q=${cotizacion.codigo}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {cotizacion.codigo}
                        </Link>
                        <p className="mt-0.5 text-[10px] text-on-surface-variant">
                          Emitida {formatDate(cotizacion.fechaEmision)}
                        </p>
                        {cotizacion.detalles.length > 0 ? (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[10px] font-medium text-primary">
                              Ver {cotizacion.detalles.length} línea(s)
                            </summary>
                            <ul className="mt-1.5 w-56 space-y-1 rounded-lg border border-outline-variant/70 bg-surface p-2 text-[10px]">
                              {cotizacion.detalles.map((line) => (
                                <li key={line.id} className="flex justify-between gap-2">
                                  <span className="truncate text-on-surface-variant">
                                    {line.cantidad}× {line.descripcion}
                                  </span>
                                  <span className="shrink-0 font-medium tabular-nums">
                                    {money(line.subtotal)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : null}
                      </td>
                      <td className="max-w-[220px] align-top">
                        <p className="truncate font-medium">{cotizacion.cliente.nombreRazonSocial}</p>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          {cotizacion.cliente.tipoDocumento} {cotizacion.cliente.numeroDocumento}
                        </p>
                      </td>
                      <td className="align-top">
                        <span className="inline-flex rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                          {cotizacion.vehiculo.placa}
                        </span>
                        <p className="mt-1 max-w-[160px] truncate text-[11px] text-on-surface-variant">
                          {cotizacion.vehiculo.marca} {cotizacion.vehiculo.modelo}
                        </p>
                      </td>
                      <td className="whitespace-nowrap align-top text-xs">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="size-3.5 text-on-surface-variant" />
                          {formatDate(cotizacion.fechaVigencia)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-right align-top">
                        <p className="font-semibold tabular-nums">{money(cotizacion.total)}</p>
                        <p className="text-[10px] text-on-surface-variant tabular-nums">
                          Subtotal {money(cotizacion.subtotal)}
                        </p>
                      </td>
                      <td className="align-top">
                        <Badge tone={estado.tone} dot>
                          {estado.label}
                        </Badge>
                        {cotizacion.orden ? (
                          <Link
                            href={`/ordenes/${cotizacion.orden.id}`}
                            className="mt-1 block font-mono text-[10px] font-semibold text-primary hover:underline"
                          >
                            {cotizacion.orden.numeroOt}
                          </Link>
                        ) : null}
                      </td>
                      <td className="align-top">
                        <div className="flex items-center justify-end gap-1">
                          <CotizacionFormModal
                            clientes={clienteOptions}
                            empresa={empresaData}
                            servicios={servicios.map((servicio) => ({
                              id: servicio.id,
                              codigo: servicio.codigo,
                              nombre: servicio.nombre,
                              precioBase: num(servicio.precioBase),
                            }))}
                            items={items.map((item) => ({
                              id: item.id,
                              codigoSku: item.codigoSku,
                              descripcion: item.descripcion,
                              precioVenta: num(item.precioVenta),
                              unidadMedida: item.unidadMedida,
                            }))}
                            cotizacion={{
                              id: cotizacion.id,
                              codigo: cotizacion.codigo,
                              fechaEmision: formatDate(cotizacion.fechaEmision),
                              clienteId: cotizacion.clienteId,
                              vehiculoId: cotizacion.vehiculoId,
                              fechaVigencia: toDateInput(cotizacion.fechaVigencia),
                              estado: cotizacion.estado,
                              notas: cotizacion.notas,
                              subtotal: num(cotizacion.subtotal),
                              igv: num(cotizacion.igv),
                              total: num(cotizacion.total),
                              detalles: cotizacion.detalles.map((line) => ({
                                tipo: line.tipo,
                                servicioId: line.servicioId,
                                itemId: line.itemId,
                                descripcion: line.descripcion,
                                cantidad: line.cantidad,
                                precioUnitario: num(line.precioUnitario),
                              })),
                            }}
                          />
                          <CotizacionActions
                            cotizacionId={cotizacion.id}
                            estado={cotizacion.estado}
                            ordenId={cotizacion.orden?.id}
                          />
                          {cotizacion.estado !== "CONVERTIDA_A_OT" ? (
                            <DeleteButton
                              action={deleteCotizacion.bind(null, cotizacion.id)}
                              entity={`la cotización ${cotizacion.codigo}`}
                              iconOnly
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
