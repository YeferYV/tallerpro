import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  Plus,
  ReceiptText,
  SearchX,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { OrdenFormModal } from "@/components/forms/order-form";
import { OrdenEstadoSelect } from "@/components/forms/orden-estado-select";
import { ESTADO_ORDEN, formatDate, formatDateLong, money, num, toDateInput } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Órdenes de trabajo" };

type SearchParams = Promise<{
  q?: string;
  estado?: string;
  vencidas?: string;
  nueva?: string;
}>;

const ESTADOS = ["EN_ESPERA", "EN_PROCESO", "FINALIZADA", "ENTREGADA", "ANULADA"] as const;

export default async function OrdenesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.OrdenTrabajoWhereInput = {};

  if (params.q) {
    where.OR = [
      { numeroOt: { contains: params.q } },
      { vehiculo: { placa: { contains: params.q } } },
      { cliente: { nombreRazonSocial: { contains: params.q } } },
    ];
  }
  if (params.estado && ESTADOS.includes(params.estado as (typeof ESTADOS)[number])) {
    where.estado = params.estado as (typeof ESTADOS)[number];
  }
  if (params.vencidas === "1") {
    where.estado = { in: ["EN_PROCESO", "EN_ESPERA"] };
    where.fechaEntregaEstimada = { lt: new Date() };
  }

  const now = new Date();
  const [
    ordenes,
    total,
    enProceso,
    vencidas,
    saldo,
    clientes,
    servicios,
    personal,
    items,
    empresa,
  ] = await Promise.all([
    prisma.ordenTrabajo.findMany({
      where,
      orderBy: [{ fechaIngreso: "desc" }, { numeroOt: "desc" }],
      include: {
        cliente: true,
        vehiculo: true,
        cotizacion: { select: { codigo: true } },
        detallesServicios: { include: { servicio: true, personal: true } },
        detallesItems: { include: { item: true } },
      },
    }),
    prisma.ordenTrabajo.count(),
    prisma.ordenTrabajo.count({ where: { estado: "EN_PROCESO" } }),
    prisma.ordenTrabajo.count({
      where: { estado: { in: ["EN_PROCESO", "EN_ESPERA"] }, fechaEntregaEstimada: { lt: now } },
    }),
    prisma.ordenTrabajo.aggregate({
      where: { estado: { in: ["EN_PROCESO", "EN_ESPERA", "FINALIZADA"] } },
      _sum: { saldoPendiente: true },
    }),
    prisma.cliente.findMany({
      orderBy: { nombreRazonSocial: "asc" },
      include: { vehiculos: { orderBy: { placa: "asc" } } },
    }),
    prisma.servicioCatalogo.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.personal.findMany({ where: { activo: true }, orderBy: { apellidos: "asc" } }),
    prisma.almacenInventario.findMany({
      where: { stockActual: { gt: 0 } },
      orderBy: { descripcion: "asc" },
    }),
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
      color: vehiculo.color,
      vinChasis: vehiculo.vinChasis,
      kilometrajeActual: vehiculo.kilometrajeActual,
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
      }
    : null;

  const kpis = [
    {
      label: "Órdenes registradas",
      value: total,
      helper: "Histórico completo del taller",
      icon: ClipboardList,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "En proceso",
      value: enProceso,
      helper: "Vehículos actualmente en taller",
      icon: Wrench,
      accent: "bg-sky-50 text-sky-600",
    },
    {
      label: "Entregas vencidas",
      value: vencidas,
      helper: "Órdenes activas fuera de fecha",
      icon: AlertTriangle,
      accent: "bg-red-50 text-red-600",
    },
    {
      label: "Saldo por cobrar",
      value: money(num(saldo._sum.saldoPendiente)),
      helper: "Órdenes activas y finalizadas",
      icon: ReceiptText,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Órdenes de trabajo"
        subtitle="Administra las reparaciones y el seguimiento de los vehículos del taller."
        actions={
          <>
            <Link href="/programacion" className="btn btn-secondary">
              <CalendarDays className="size-4" /> Programación
            </Link>
            <OrdenFormModal
              clientes={clienteOptions}
              empresa={empresaData}
              servicios={servicios.map((servicio) => ({
                id: servicio.id,
                codigo: servicio.codigo,
                nombre: servicio.nombre,
                precioBase: num(servicio.precioBase),
                personalDefaultId: servicio.personalDefaultId,
                activo: servicio.activo,
              }))}
              personal={personal.map((persona) => ({
                id: persona.id,
                nombre: `${persona.nombres} ${persona.apellidos}`,
                activo: persona.activo,
              }))}
              items={items.map((item) => ({
                id: item.id,
                codigoSku: item.codigoSku,
                descripcion: item.descripcion,
                precioVenta: num(item.precioVenta),
                unidadMedida: item.unidadMedida,
                stockActual: item.stockActual,
              }))}
              defaultOpen={params.nueva === "1"}
            />
          </>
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
            <h2 className="card-title">Lista de órdenes de trabajo</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {ordenes.length} {ordenes.length === 1 ? "resultado" : "resultados"}
            </span>
            {params.vencidas === "1" ? <Badge tone="danger">Solo vencidas</Badge> : null}
          </div>
          <FilterForm className="xl:justify-end">
            <SearchField placeholder="Buscar por número de orden, placa o cliente…" />
            <select name="estado" defaultValue={params.estado ?? ""} className="select h-9 w-40 text-sm">
              <option value="">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {ESTADO_ORDEN[estado].label}
                </option>
              ))}
            </select>
            <select name="vencidas" defaultValue={params.vencidas ?? ""} className="select h-9 w-36 text-sm">
              <option value="">Todas las entregas</option>
              <option value="1">Solo vencidas</option>
            </select>
          </FilterForm>
        </div>

        {ordenes.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin órdenes de trabajo"
            description="Ajusta los filtros o registra una nueva orden para comenzar a operar."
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
                  <th>F. ingreso</th>
                  <th>F. estimada</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ordenes.map((orden) => {
                  const activa = ["EN_PROCESO", "EN_ESPERA"].includes(orden.estado);
                  const vencida = activa && orden.fechaEntregaEstimada < now;
                  const serviciosResumen =
                    orden.detallesServicios.map((line) => line.servicio.nombre).join(" + ") ||
                    "Sin servicios";
                  const rowPersonal = new Map(
                    personal.map((persona) => [
                      persona.id,
                      {
                        id: persona.id,
                        nombre: `${persona.nombres} ${persona.apellidos}`,
                        activo: persona.activo,
                      },
                    ]),
                  );
                  for (const line of orden.detallesServicios) {
                    if (!rowPersonal.has(line.personalId)) {
                      rowPersonal.set(line.personalId, {
                        id: line.personalId,
                        nombre: `${line.personal.nombres} ${line.personal.apellidos}`,
                        activo: line.personal.activo,
                      });
                    }
                  }
                  const rowItems = new Map(
                    items.map((item) => [
                      item.id,
                      {
                        id: item.id,
                        codigoSku: item.codigoSku,
                        descripcion: item.descripcion,
                        precioVenta: num(item.precioVenta),
                        unidadMedida: item.unidadMedida,
                        stockActual: item.stockActual,
                      },
                    ]),
                  );
                  for (const line of orden.detallesItems) {
                    if (!rowItems.has(line.itemId)) {
                      rowItems.set(line.itemId, {
                        id: line.itemId,
                        codigoSku: line.item.codigoSku,
                        descripcion: line.item.descripcion,
                        precioVenta: num(line.item.precioVenta),
                        unidadMedida: line.item.unidadMedida,
                        stockActual: line.item.stockActual,
                      });
                    }
                  }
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
                      <td>
                        <span className="inline-flex rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
                          {orden.vehiculo.placa}
                        </span>
                      </td>
                      <td className="max-w-[220px]">
                        <p className="truncate font-medium">{orden.cliente.nombreRazonSocial}</p>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          {orden.cliente.tipoDocumento} {orden.cliente.numeroDocumento}
                        </p>
                      </td>
                      <td className="max-w-[220px]">
                        <p className="truncate text-sm text-on-surface-variant">{serviciosResumen}</p>
                      </td>
                      <td className="whitespace-nowrap text-xs">{formatDate(orden.fechaIngreso)}</td>
                      <td className="whitespace-nowrap text-xs">
                        <span className={cn(vencida && "font-semibold text-danger")}>
                          {formatDate(orden.fechaEntregaEstimada)}
                        </span>
                        {vencida ? (
                          <span className="mt-0.5 block text-[10px] font-medium text-danger">Vencida</span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap">
                        <p className="font-semibold tabular-nums">{money(orden.total)}</p>
                        <p className="text-[10px] text-on-surface-variant tabular-nums">
                          Saldo {money(orden.saldoPendiente)}
                        </p>
                      </td>
                      <td>
                        <OrdenEstadoSelect ordenId={orden.id} estado={orden.estado} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <OrdenFormModal
                            clientes={clienteOptions}
                            empresa={empresaData}
                            servicios={servicios.map((servicio) => ({
                              id: servicio.id,
                              codigo: servicio.codigo,
                              nombre: servicio.nombre,
                              precioBase: num(servicio.precioBase),
                              personalDefaultId: servicio.personalDefaultId,
                              activo: servicio.activo,
                            }))}
                            personal={[...rowPersonal.values()]}
                            items={[...rowItems.values()]}
                            orden={{
                              id: orden.id,
                              numeroOt: orden.numeroOt,
                              fechaRegistro: formatDate(orden.createdAt),
                              clienteId: orden.clienteId,
                              vehiculoId: orden.vehiculoId,
                              fechaIngreso: toDateInput(orden.fechaIngreso),
                              fechaEntregaEstimada: toDateInput(orden.fechaEntregaEstimada),
                              estado: orden.estado,
                              montoAdelanto: num(orden.montoAdelanto),
                              subtotal: num(orden.subtotal),
                              descuento: num(orden.descuento),
                              igv: num(orden.igv),
                              total: num(orden.total),
                              saldoPendiente: num(orden.saldoPendiente),
                              observaciones: orden.observaciones,
                              cotizacionCodigo: orden.cotizacion?.codigo ?? null,
                              detallesServicios: orden.detallesServicios.map((line) => ({
                                servicioId: line.servicioId,
                                nombre: line.servicio.nombre,
                                personalId: line.personalId,
                                personalNombre: `${line.personal.nombres} ${line.personal.apellidos}`,
                                cantidad: line.cantidad,
                                precioUnitario: num(line.precioUnitario),
                                montoDestajo: num(line.montoDestajo),
                                destajoLiquidado: line.destajoLiquidado,
                              })),
                              detallesItems: orden.detallesItems.map((line) => ({
                                itemId: line.itemId,
                                nombre: line.item.descripcion,
                                unidad: line.item.unidadMedida,
                                cantidad: line.cantidad,
                                precioUnitario: num(line.precioUnitario),
                              })),
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant px-5 py-3 text-xs text-on-surface-variant">
          <span>
            Mostrando {ordenes.length} de {total} órdenes
          </span>
          <span>Actualizado al {formatDateLong(new Date())}</span>
        </div>
      </section>
    </div>
  );
}
