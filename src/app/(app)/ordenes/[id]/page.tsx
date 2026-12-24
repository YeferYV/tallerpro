import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  UserRound,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/ui/print-button";
import { OrdenEstadoSelect } from "@/components/forms/orden-estado-select";
import {
  AddItemModal,
  AddServicioModal,
  AdelantoModal,
} from "@/components/forms/orden-detalle-forms";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteGasto } from "@/lib/actions/gastos";
import {
  CATEGORIA_GASTO_LABEL,
  ESTADO_GASTO,
  ESTADO_ORDEN,
  formatDate,
  formatDateTime,
  money,
  num,
} from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Detalle de orden de trabajo" };

type Params = Promise<{ id: string }>;

export default async function OrdenDetallePage({ params }: { params: Params }) {
  const { id } = await params;

  const orden = await prisma.ordenTrabajo.findUnique({
    where: { id },
    include: {
      cliente: true,
      vehiculo: true,
      cotizacion: true,
      detallesServicios: {
        include: { servicio: true, personal: true },
        orderBy: { id: "asc" },
      },
      detallesItems: {
        include: { item: true },
        orderBy: { id: "asc" },
      },
      gastos: {
        include: { personal: true },
        orderBy: { fecha: "desc" },
      },
    },
  });

  if (!orden) notFound();

  const [servicios, personal, items] = await Promise.all([
    prisma.servicioCatalogo.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.personal.findMany({ where: { activo: true }, orderBy: { apellidos: "asc" } }),
    prisma.almacenInventario.findMany({
      where: { stockActual: { gt: 0 } },
      orderBy: { descripcion: "asc" },
    }),
  ]);

  const estado = ESTADO_ORDEN[orden.estado];
  const totalDestajo = orden.detallesServicios.reduce((acc, line) => acc + num(line.montoDestajo), 0);
  const destajoPendiente = orden.detallesServicios
    .filter((line) => !line.destajoLiquidado)
    .reduce((acc, line) => acc + num(line.montoDestajo), 0);
  const totalServicios = orden.detallesServicios.reduce(
    (acc, line) => acc + line.cantidad * num(line.precioUnitario),
    0,
  );
  const totalItems = orden.detallesItems.reduce((acc, line) => acc + num(line.subtotal), 0);
  const vencida =
    ["EN_PROCESO", "EN_ESPERA"].includes(orden.estado) && orden.fechaEntregaEstimada < new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/ordenes"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" /> Volver a órdenes
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-on-surface">{orden.numeroOt}</h1>
            <Badge tone={estado.tone} dot>
              {estado.label}
            </Badge>
            {vencida ? <Badge tone="danger">Entrega vencida</Badge> : null}
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            {orden.vehiculo.marca} {orden.vehiculo.modelo} · {orden.vehiculo.placa} ·{" "}
            {orden.cliente.nombreRazonSocial}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrdenEstadoSelect ordenId={orden.id} estado={orden.estado} className="mr-1" />
          <PrintButton label="Imprimir / PDF" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" />
                <h2 className="card-title">Información del servicio</h2>
              </div>
              <span className="text-xs text-on-surface-variant">
                Ingreso: {formatDate(orden.fechaIngreso)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <UserRound className="size-3.5" /> Cliente
                </p>
                <p className="mt-2 font-semibold text-on-surface">{orden.cliente.nombreRazonSocial}</p>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  {orden.cliente.tipoDocumento} {orden.cliente.numeroDocumento}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-on-surface-variant">
                  <Phone className="size-3.5" /> {orden.cliente.telefono}
                </p>
                {orden.cliente.email ? (
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-on-surface-variant">
                    <Mail className="size-3.5 shrink-0" /> {orden.cliente.email}
                  </p>
                ) : null}
                {orden.cliente.direccion ? (
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-on-surface-variant">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" /> {orden.cliente.direccion}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Vehículo
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="inline-flex rounded bg-slate-900 px-2.5 py-1 font-mono text-sm font-bold tracking-wide text-white">
                    {orden.vehiculo.placa}
                  </span>
                  {orden.vehiculo.color ? (
                    <span className="text-xs text-on-surface-variant">{orden.vehiculo.color}</span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm font-medium text-on-surface">
                  {orden.vehiculo.marca} {orden.vehiculo.modelo}
                </p>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Año {orden.vehiculo.anioFabricacion}
                  {orden.vehiculo.kilometrajeActual
                    ? ` · ${orden.vehiculo.kilometrajeActual.toLocaleString("es-PE")} km`
                    : ""}
                </p>
                {orden.vehiculo.vinChasis ? (
                  <p className="mt-1 font-mono text-[11px] text-on-surface-variant">
                    VIN {orden.vehiculo.vinChasis}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2 xl:col-span-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Programación
                </p>
                <dl className="mt-2 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-on-surface-variant">Entrega estimada</dt>
                    <dd className={cn("font-medium", vencida ? "text-danger" : "text-on-surface")}>
                      {formatDate(orden.fechaEntregaEstimada)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-on-surface-variant">Entrega real</dt>
                    <dd className="font-medium text-on-surface">{formatDate(orden.fechaEntregaReal)}</dd>
                  </div>
                  {orden.cotizacion ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-on-surface-variant">Cotización origen</dt>
                      <dd>
                        <Link href="/cotizaciones" className="font-mono font-medium text-primary hover:underline">
                          {orden.cotizacion.codigo}
                        </Link>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4">
              <div className="flex items-center gap-2">
                <Wrench className="size-4 text-primary" />
                <h2 className="card-title">Servicios ejecutados</h2>
                <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                  {orden.detallesServicios.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AddServicioModal
                  ordenId={orden.id}
                  servicios={servicios.map((servicio) => ({
                    id: servicio.id,
                    codigo: servicio.codigo,
                    nombre: servicio.nombre,
                    precioBase: num(servicio.precioBase),
                    personalDefaultId: servicio.personalDefaultId,
                  }))}
                  personal={personal.map((persona) => ({
                    id: persona.id,
                    nombre: `${persona.nombres} ${persona.apellidos}`,
                  }))}
                />
                <AddItemModal
                  ordenId={orden.id}
                  items={items.map((item) => ({
                    id: item.id,
                    codigoSku: item.codigoSku,
                    descripcion: item.descripcion,
                    precioVenta: num(item.precioVenta),
                    unidadMedida: item.unidadMedida,
                    stockActual: item.stockActual,
                  }))}
                />
              </div>
            </div>

            {orden.detallesServicios.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-on-surface-variant">
                Esta orden aún no tiene servicios registrados.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Servicio</th>
                      <th>Técnico</th>
                      <th className="text-right">Cant.</th>
                      <th className="text-right">P. unitario</th>
                      <th className="text-right">Destajo</th>
                      <th className="text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orden.detallesServicios.map((line) => (
                      <tr key={line.id}>
                        <td>
                          <p className="font-medium">{line.servicio.nombre}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-on-surface-variant">
                            {line.servicio.codigo}
                          </p>
                        </td>
                        <td className="text-xs">
                          {line.personal.nombres} {line.personal.apellidos}
                        </td>
                        <td className="text-right tabular-nums">{line.cantidad}</td>
                        <td className="text-right tabular-nums">{money(line.precioUnitario)}</td>
                        <td className="text-right">
                          <p className="tabular-nums">{money(line.montoDestajo)}</p>
                          <span
                            className={cn(
                              "mt-0.5 inline-flex text-[10px] font-semibold",
                              line.destajoLiquidado ? "text-emerald-600" : "text-amber-600",
                            )}
                          >
                            {line.destajoLiquidado ? "Liquidado" : "Pendiente"}
                          </span>
                        </td>
                        <td className="text-right font-semibold tabular-nums">
                          {money(line.cantidad * num(line.precioUnitario))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4">
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" />
                <h2 className="card-title">Materiales y repuestos</h2>
                <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                  {orden.detallesItems.length}
                </span>
              </div>
            </div>
            {orden.detallesItems.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-on-surface-variant">
                Esta orden no tiene materiales consumidos.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Material</th>
                      <th className="text-right">Cant.</th>
                      <th className="text-right">P. unitario</th>
                      <th className="text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orden.detallesItems.map((line) => (
                      <tr key={line.id}>
                        <td className="font-mono text-xs font-semibold text-on-surface-variant">
                          {line.item.codigoSku}
                        </td>
                        <td>
                          <p className="font-medium">{line.item.descripcion}</p>
                          <p className="mt-0.5 text-[11px] text-on-surface-variant">
                            {line.item.marca} · {line.item.unidadMedida}
                          </p>
                        </td>
                        <td className="text-right tabular-nums">{line.cantidad}</td>
                        <td className="text-right tabular-nums">{money(line.precioUnitario)}</td>
                        <td className="text-right font-semibold tabular-nums">{money(line.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {orden.observaciones ? (
            <section className="card p-5">
              <h2 className="card-title">Observaciones e inventario inicial</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-on-surface-variant">{orden.observaciones}</p>
            </section>
          ) : null}

          {orden.gastos.length > 0 ? (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
                <h2 className="card-title">Gastos vinculados a la orden</h2>
                <span className="text-xs text-on-surface-variant">{orden.gastos.length} registro(s)</span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Concepto</th>
                      <th>Categoría</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                      <th className="text-right">Monto</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orden.gastos.map((gasto) => {
                      const estadoGasto = ESTADO_GASTO[gasto.estado];
                      return (
                        <tr key={gasto.id}>
                          <td className="font-mono text-xs">{gasto.codigoGasto}</td>
                          <td className="max-w-[260px] truncate">{gasto.concepto}</td>
                          <td className="text-xs text-on-surface-variant">
                            {CATEGORIA_GASTO_LABEL[gasto.categoria]}
                          </td>
                          <td className="whitespace-nowrap text-xs">{formatDate(gasto.fecha)}</td>
                          <td>
                            <Badge tone={estadoGasto.tone}>{estadoGasto.label}</Badge>
                          </td>
                          <td className="text-right font-semibold tabular-nums">{money(gasto.monto)}</td>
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <section className="card overflow-hidden">
            <div className="border-b border-outline-variant px-5 py-4">
              <h2 className="card-title">Estado de cuenta</h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">Importes en soles peruanos</p>
            </div>
            <div className="space-y-2 p-5 text-sm">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Servicios</span>
                <span className="tabular-nums text-on-surface">{money(totalServicios)}</span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Materiales</span>
                <span className="tabular-nums text-on-surface">{money(totalItems)}</span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Subtotal</span>
                <span className="tabular-nums text-on-surface">{money(orden.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Descuento</span>
                <span className="tabular-nums text-danger">−{money(orden.descuento)}</span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Base imponible</span>
                <span className="tabular-nums text-on-surface">
                  {money(num(orden.subtotal) - num(orden.descuento))}
                </span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>IGV (18%)</span>
                <span className="tabular-nums text-on-surface">{money(orden.igv)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-outline-variant pt-2 text-base font-bold">
                <span>Total</span>
                <span className="tabular-nums">{money(orden.total)}</span>
              </div>
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Adelanto recibido</span>
                <span className="tabular-nums text-emerald-700">{money(orden.montoAdelanto)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-800">
                <span>Saldo pendiente</span>
                <span className="tabular-nums">{money(orden.saldoPendiente)}</span>
              </div>
              <div className="pt-2">
                <AdelantoModal
                  ordenId={orden.id}
                  montoAdelanto={num(orden.montoAdelanto)}
                  total={num(orden.total)}
                />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="card-title">Resumen operativo</h2>
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-on-surface-variant">
                  <CalendarClock className="size-3.5" /> Ingreso
                </span>
                <span className="font-medium">{formatDateTime(orden.fechaIngreso)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-on-surface-variant">
                  <CheckCircle2 className="size-3.5" /> Destajo total
                </span>
                <span className="font-medium tabular-nums">{money(totalDestajo)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-on-surface-variant">
                  <CircleDollarSign className="size-3.5" /> Destajo pendiente
                </span>
                <span className={cn("font-medium tabular-nums", destajoPendiente > 0 && "text-amber-700")}>
                  {money(destajoPendiente)}
                </span>
              </div>
              {orden.cotizacion ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-on-surface-variant">
                    <FileText className="size-3.5" /> Cotización
                  </span>
                  <span className="font-mono font-medium">{orden.cotizacion.codigo}</span>
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="card-title">Siguiente paso</h2>
            <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
              {orden.estado === "EN_ESPERA"
                ? "La orden está pendiente de inicio. Asigna una bahía y confirma los repuestos antes de comenzar."
                : orden.estado === "EN_PROCESO"
                  ? "El vehículo está en taller. Al terminar los trabajos, marca la orden como finalizada para habilitar la liquidación de destajos."
                  : orden.estado === "FINALIZADA"
                    ? "Los trabajos están listos. Registra el pago del saldo y marca la orden como entregada al cliente."
                    : orden.estado === "ENTREGADA"
                      ? "La orden fue entregada. Verifica que los destajos pendientes hayan sido liquidados en el módulo de salidas."
                      : "La orden está anulada. No se realizan más cambios operativos sobre ella."}
            </p>
            <Link href="/salidas" className="btn btn-secondary btn-sm mt-4 w-full">
              Ir a salidas y gastos
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
