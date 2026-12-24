"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, Plus, ShoppingCart, Trash2, Wrench } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { PrintButton } from "@/components/ui/print-button";
import { DatePicker } from "@/components/ui/date-picker";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createOrden, updateOrden } from "@/lib/actions/ordenes";
import { useModalAction } from "@/components/forms/use-modal-action";
import { useOrderDraftStore } from "@/stores/order-draft-store";
import { calcOrderTotals, ESTADO_ORDEN, formatDate, money, toDateInput } from "@/lib/format";
import { cn } from "@/lib/cn";

export type OrderFormCliente = {
  id: string;
  nombre: string;
  documento: string;
  tipoDocumento?: string;
  telefono?: string;
  email?: string | null;
  direccion?: string | null;
  vehiculos: {
    id: string;
    placa: string;
    marca: string;
    modelo: string;
    anio: number;
    color?: string;
    vinChasis?: string | null;
    kilometrajeActual?: number | null;
  }[];
};

type Props = {
  clientes: OrderFormCliente[];
  empresa: {
    razonSocial: string;
    ruc: string;
    telefono: string;
    email: string | null;
    direccion: string;
    logoUrl: string | null;
  } | null;
  servicios: {
    id: string;
    codigo: string;
    nombre: string;
    precioBase: number;
    personalDefaultId: string | null;
    activo?: boolean;
  }[];
  personal: { id: string; nombre: string; activo?: boolean }[];
  items: {
    id: string;
    codigoSku: string;
    descripcion: string;
    precioVenta: number;
    unidadMedida: string;
    stockActual: number;
  }[];
  orden?: {
    id: string;
    numeroOt: string;
    fechaRegistro: string;
    clienteId: string;
    vehiculoId: string;
    fechaIngreso: string;
    fechaEntregaEstimada: string;
    estado: string;
    montoAdelanto: number;
    subtotal: number;
    descuento: number;
    igv: number;
    total: number;
    saldoPendiente: number;
    observaciones: string | null;
    cotizacionCodigo: string | null;
    detallesServicios: {
      servicioId: string;
      nombre: string;
      personalId: string;
      personalNombre: string;
      cantidad: number;
      precioUnitario: number;
      montoDestajo: number;
      destajoLiquidado: boolean;
    }[];
    detallesItems: {
      itemId: string;
      nombre: string;
      unidad: string;
      cantidad: number;
      precioUnitario: number;
    }[];
  };
  defaultOpen?: boolean;
};

export function OrdenFormModal({ clientes, empresa, servicios, personal, items, orden, defaultOpen }: Props) {
  const isEdit = Boolean(orden);
  const [printRoot, setPrintRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setPrintRoot(document.body);
  }, []);

  const hasLiquidatedDestajos = orden?.detallesServicios.some((line) => line.destajoLiquidado) ?? false;
  const isTerminal = orden ? ["FINALIZADA", "ENTREGADA", "ANULADA"].includes(orden.estado) : false;
  const isReadOnly = isTerminal || hasLiquidatedDestajos;
  const draft = useOrderDraftStore();
  const { open, setOpen, state, formAction } = useModalAction(isEdit ? updateOrden : createOrden, {
    defaultOpen,
    onSuccess: () => {
      draft.clear();
      setObservaciones("");
      setAdelanto(0);
      setDescuento(0);
    },
  });
  const errors = state?.fieldErrors ?? {};

  const initialCliente = clientes.find((item) => item.id === orden?.clienteId) ?? clientes[0];
  const existingItemIds = new Set(orden?.detallesItems.map((line) => line.itemId) ?? []);
  const selectableItems = items.filter((item) => item.stockActual > 0 || existingItemIds.has(item.id));
  const selectableServices = servicios.filter((service) => service.activo !== false);
  const selectablePersonal = personal.filter((person) => person.activo !== false);
  const [clienteId, setClienteId] = useState(orden?.clienteId ?? clientes[0]?.id ?? "");
  const cliente = clientes.find((item) => item.id === clienteId);
  const [vehiculoId, setVehiculoId] = useState(orden?.vehiculoId ?? initialCliente?.vehiculos[0]?.id ?? "");
  const vehiculo = cliente?.vehiculos.find((item) => item.id === vehiculoId);
  const [fechaIngreso, setFechaIngreso] = useState(() => orden?.fechaIngreso ?? toDateInput(new Date()));
  const [fechaEntrega, setFechaEntrega] = useState(() => {
    if (orden) return orden.fechaEntregaEstimada;
    const date = new Date();
    date.setDate(date.getDate() + 4);
    return toDateInput(date);
  });
  const [adelanto, setAdelanto] = useState(orden?.montoAdelanto ?? 0);
  const [descuento, setDescuento] = useState(orden?.descuento ?? 0);
  const [observaciones, setObservaciones] = useState(orden?.observaciones ?? "");
  const [serviceId, setServiceId] = useState(selectableServices[0]?.id ?? "");
  const [itemId, setItemId] = useState(selectableItems[0]?.id ?? "");

  const totals = useMemo(
    () => calcOrderTotals([...draft.servicios, ...draft.items], Number(descuento) || 0),
    [draft.servicios, draft.items, descuento],
  );

  const payload = JSON.stringify({
    clienteId,
    vehiculoId,
    fechaIngreso,
    fechaEntregaEstimada: fechaEntrega,
    montoAdelanto: Number(adelanto) || 0,
    descuento: Number(descuento) || 0,
    observaciones,
    servicios: draft.servicios.map((line) => ({
      servicioId: line.servicioId,
      personalId: line.personalId,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
      montoDestajo: line.montoDestajo,
    })),
    items: draft.items.map((line) => ({
      itemId: line.itemId,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
    })),
  });

  const selectedService = selectableServices.find((servicio) => servicio.id === serviceId);
  const selectedItem = selectableItems.find((item) => item.id === itemId);

  const printLines = [
    ...draft.servicios.map((line) => ({
      tipo: "Servicio",
      descripcion: line.nombre,
      detalle: personal.find((person) => person.id === line.personalId)?.nombre ?? "—",
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
    })),
    ...draft.items.map((line) => ({
      tipo: "Material",
      descripcion: line.nombre,
      detalle: line.unidad,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
    })),
  ];

  function changeCliente(value: string) {
    setClienteId(value);
    const nextCliente = clientes.find((item) => item.id === value);
    setVehiculoId(nextCliente?.vehiculos[0]?.id ?? "");
  }

  function addService() {
    if (!selectedService) return;
    draft.addServicio({
      servicioId: selectedService.id,
      nombre: selectedService.nombre,
      personalId:
        selectablePersonal.find((person) => person.id === selectedService.personalDefaultId)?.id ??
        selectablePersonal[0]?.id ??
        "",
      cantidad: 1,
      precioUnitario: selectedService.precioBase,
      montoDestajo: Math.round(selectedService.precioBase * 0.25 * 100) / 100,
    });
  }

  function addItem() {
    if (!selectedItem) return;
    const alreadyUsed =
      orden?.detallesItems
        .filter((line) => line.itemId === selectedItem.id)
        .reduce((sum, line) => sum + line.cantidad, 0) ?? 0;
    draft.addItem({
      itemId: selectedItem.id,
      nombre: selectedItem.descripcion,
      unidad: selectedItem.unidadMedida,
      cantidad: 1,
      precioUnitario: selectedItem.precioVenta,
      stock: selectedItem.stockActual + alreadyUsed,
    });
  }

  function openForm() {
    if (orden) {
      setClienteId(orden.clienteId);
      setVehiculoId(orden.vehiculoId);
      setFechaIngreso(orden.fechaIngreso);
      setFechaEntrega(orden.fechaEntregaEstimada);
      setAdelanto(orden.montoAdelanto);
      setDescuento(orden.descuento);
      setObservaciones(orden.observaciones ?? "");
      draft.clear();
      for (const line of orden.detallesServicios) {
        draft.addServicio({
          servicioId: line.servicioId,
          nombre: line.nombre,
          personalId: line.personalId,
          cantidad: line.cantidad,
          precioUnitario: line.precioUnitario,
          montoDestajo: line.montoDestajo,
        });
      }
      for (const line of orden.detallesItems) {
        const item = items.find((candidate) => candidate.id === line.itemId);
        const previouslyUsed = orden.detallesItems
          .filter((current) => current.itemId === line.itemId)
          .reduce((sum, current) => sum + current.cantidad, 0);
        draft.addItem({
          itemId: line.itemId,
          nombre: line.nombre,
          unidad: line.unidad,
          cantidad: line.cantidad,
          precioUnitario: line.precioUnitario,
          stock: (item?.stockActual ?? 0) + previouslyUsed,
        });
      }
    }
    setOpen(true);
  }

  const lineError = errors.lineas?.[0] ?? errors[""]?.[0];

  return (
    <>
      <button
        type="button"
        onClick={openForm}
        className={isEdit ? "btn-icon" : "btn btn-primary"}
        title={isEdit ? `Ver y editar ${orden?.numeroOt}` : undefined}
        aria-label={orden ? `Ver y editar la orden ${orden.numeroOt}` : undefined}
      >
        {isEdit ? <Eye className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Nueva orden"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? `Orden de trabajo ${orden?.numeroOt}` : "Generar orden de trabajo"}
        description={
          isReadOnly
            ? hasLiquidatedDestajos
              ? "Esta orden tiene destajos liquidados y solo puede consultarse."
              : "Esta orden está finalizada, entregada o anulada y solo puede consultarse."
            : isEdit
              ? "Actualiza los datos, servicios y materiales de la orden de trabajo."
              : "Registra el vehículo, los servicios y los materiales de la reparación."
        }
        size="xl"
      >
        <form action={formAction} className="space-y-5">
          {orden ? <input type="hidden" name="id" value={orden.id} /> : null}
          <input type="hidden" name="payload" value={payload} />
          <FormFeedback state={state} />
          {isReadOnly ? (
            <p className="rounded-lg bg-surface px-3 py-2 text-xs text-on-surface-variant">
              {hasLiquidatedDestajos
                ? "No se puede editar porque hay destajos liquidados."
                : "No se puede editar una orden finalizada, entregada o anulada."}
            </p>
          ) : null}
          <fieldset disabled={isReadOnly} className="contents">

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="clienteId">
                Cliente
              </label>
              <select
                id="clienteId"
                value={clienteId}
                onChange={(event) => changeCliente(event.target.value)}
                className="select"
              >
                {clientes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre} · {item.documento}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.clienteId} />
            </div>
            <div>
              <label className="field-label" htmlFor="vehiculoId">
                Vehículo
              </label>
              <select
                id="vehiculoId"
                value={vehiculoId}
                onChange={(event) => setVehiculoId(event.target.value)}
                className="select"
              >
                {cliente?.vehiculos.length ? (
                  cliente.vehiculos.map((vehiculo) => (
                    <option key={vehiculo.id} value={vehiculo.id}>
                      {vehiculo.placa} · {vehiculo.marca} {vehiculo.modelo} {vehiculo.anio}
                    </option>
                  ))
                ) : (
                  <option value="">El cliente no tiene vehículos</option>
                )}
              </select>
              <FieldError errors={errors.vehiculoId} />
            </div>
            <div>
              <label className="field-label" htmlFor="fechaIngreso">
                Fecha de ingreso
              </label>
              <DatePicker
                id="fechaIngreso"
                value={fechaIngreso}
                onChange={setFechaIngreso}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="fechaEntrega">
                Entrega estimada
              </label>
              <DatePicker
                id="fechaEntrega"
                value={fechaEntrega}
                onChange={setFechaEntrega}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="adelanto">
                Adelanto recibido (S/)
              </label>
              <input
                id="adelanto"
                type="number"
                step="0.01"
                min="0"
                value={adelanto}
                onChange={(event) => setAdelanto(Number(event.target.value))}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="descuento">
                Descuento (S/)
              </label>
              <input
                id="descuento"
                type="number"
                step="0.01"
                min="0"
                max={totals.subtotal}
                value={descuento}
                onChange={(event) => setDescuento(Number(event.target.value))}
                className="input"
              />
              <p className="mt-1 text-[10px] text-on-surface-variant">
                Se aplica al subtotal antes de calcular el IGV.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant">
            <div className="flex flex-col gap-3 border-b border-outline-variant p-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="field-label" htmlFor="servicioAdd">
                  Agregar servicio del catálogo
                </label>
                <select
                  id="servicioAdd"
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                  className="select h-9"
                >
                  {selectableServices.map((servicio) => (
                    <option key={servicio.id} value={servicio.id}>
                      {servicio.codigo} · {servicio.nombre} · {money(servicio.precioBase)}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addService}>
                <Plus className="size-3.5" /> Agregar servicio
              </button>
            </div>
            <div className="flex flex-col gap-3 border-b border-outline-variant p-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="field-label" htmlFor="itemAdd">
                  Agregar repuesto o material
                </label>
                <select
                  id="itemAdd"
                  value={itemId}
                  onChange={(event) => setItemId(event.target.value)}
                  className="select h-9"
                >
                  {selectableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.codigoSku} · {item.descripcion} · {money(item.precioVenta)} ({item.stockActual}{" "}
                      {item.unidadMedida})
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
                <Plus className="size-3.5" /> Agregar material
              </button>
            </div>

            <div className="space-y-4 p-4">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <Wrench className="size-3.5" /> Servicios ({draft.servicios.length})
                </p>
                {draft.servicios.length === 0 ? (
                  <p className="rounded-lg bg-surface py-3 text-center text-xs text-on-surface-variant">
                    Aún no agregaste servicios.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draft.servicios.map((line) => (
                      <div
                        key={line.key}
                        className="grid grid-cols-2 items-end gap-2 rounded-lg border border-outline-variant/70 p-2.5 sm:grid-cols-[1.6fr_1.3fr_0.6fr_0.9fr_0.9fr_auto]"
                      >
                        <p className="col-span-2 truncate text-xs font-medium text-on-surface sm:col-span-1">
                          {line.nombre}
                        </p>
                        <select
                          value={line.personalId}
                          onChange={(event) => draft.updateServicio(line.key, { personalId: event.target.value })}
                          className="select h-8 text-xs"
                          aria-label="Técnico"
                        >
                          {[...selectablePersonal, ...(orden?.detallesServicios
                            .filter((detail) => detail.personalId === line.personalId)
                            .map((detail) => ({
                              id: detail.personalId,
                              nombre: detail.personalNombre,
                              activo: false,
                            })) ?? [])]
                            .filter((persona, index, list) => list.findIndex((entry) => entry.id === persona.id) === index)
                            .map((persona) => (
                            <option key={persona.id} value={persona.id}>
                              {persona.nombre}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={line.cantidad}
                          onChange={(event) =>
                            draft.updateServicio(line.key, { cantidad: Math.max(1, Number(event.target.value)) })
                          }
                          className="input h-8 text-xs"
                          aria-label="Cantidad"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.precioUnitario}
                          onChange={(event) =>
                            draft.updateServicio(line.key, { precioUnitario: Number(event.target.value) })
                          }
                          className="input h-8 text-xs"
                          aria-label="Precio"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.montoDestajo}
                          onChange={(event) =>
                            draft.updateServicio(line.key, { montoDestajo: Number(event.target.value) })
                          }
                          className="input h-8 text-xs"
                          aria-label="Destajo"
                          title="Monto de destajo"
                        />
                        <button
                          type="button"
                          onClick={() => draft.removeServicio(line.key)}
                          className="btn-icon size-8 self-center text-on-surface-variant hover:bg-red-50 hover:text-danger"
                          aria-label="Quitar servicio"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <ShoppingCart className="size-3.5" /> Materiales ({draft.items.length})
                </p>
                {draft.items.length === 0 ? (
                  <p className="rounded-lg bg-surface py-3 text-center text-xs text-on-surface-variant">
                    Aún no agregaste materiales.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draft.items.map((line) => (
                      <div
                        key={line.key}
                        className="grid grid-cols-2 items-end gap-2 rounded-lg border border-outline-variant/70 p-2.5 sm:grid-cols-[1.6fr_0.6fr_0.9fr_0.9fr_auto]"
                      >
                        <p className="col-span-2 truncate text-xs font-medium text-on-surface sm:col-span-1">
                          {line.nombre} <span className="text-on-surface-variant">({line.unidad})</span>
                        </p>
                        <input
                          type="number"
                          min={1}
                          max={line.stock}
                          value={line.cantidad}
                          onChange={(event) =>
                            draft.updateItem(line.key, {
                              cantidad: Math.min(line.stock || 1, Math.max(1, Number(event.target.value))),
                            })
                          }
                          className="input h-8 text-xs"
                          aria-label="Cantidad"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.precioUnitario}
                          onChange={(event) =>
                            draft.updateItem(line.key, { precioUnitario: Number(event.target.value) })
                          }
                          className="input h-8 text-xs"
                          aria-label="Precio"
                        />
                        <span className="hidden self-center text-[10px] text-on-surface-variant sm:block">
                          Stock {line.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => draft.removeItem(line.key)}
                          className="btn-icon size-8 self-center text-on-surface-variant hover:bg-red-50 hover:text-danger"
                          aria-label="Quitar material"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {lineError ? <p className="field-error">{lineError}</p> : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.4fr_1fr]">
            <div>
              <label className="field-label" htmlFor="observaciones">
                Observaciones / inventario inicial
              </label>
              <textarea
                id="observaciones"
                value={observaciones}
                onChange={(event) => setObservaciones(event.target.value)}
                placeholder="Estado del vehículo, pertenencias, indicaciones del cliente…"
                className="textarea h-full min-h-24"
              />
            </div>
            <div className="rounded-xl bg-surface p-4 text-sm">
              <div className="flex justify-between py-0.5 text-on-surface-variant">
                <span>Subtotal</span>
                <span className="tabular-nums text-on-surface">{money(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between py-0.5 text-on-surface-variant">
                <span>Descuento</span>
                <span className="tabular-nums text-danger">−{money(totals.descuento)}</span>
              </div>
              <div className="flex justify-between py-0.5 text-on-surface-variant">
                <span>Base imponible</span>
                <span className="tabular-nums text-on-surface">
                  {money(totals.subtotal - totals.descuento)}
                </span>
              </div>
              <div className="flex justify-between py-0.5 text-on-surface-variant">
                <span>IGV (18%)</span>
                <span className="tabular-nums text-on-surface">{money(totals.igv)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-outline-variant pt-2 text-base font-bold">
                <span>Total</span>
                <span className="tabular-nums">{money(totals.total)}</span>
              </div>
              <div className="mt-1 flex justify-between text-xs text-on-surface-variant">
                <span>Saldo pendiente</span>
                <span className="tabular-nums">{money(Math.max(0, totals.total - (Number(adelanto) || 0)))}</span>
              </div>
            </div>
          </div>

          </fieldset>

          <div className={cn("flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant pt-4")}>
            {isEdit && printRoot ? <PrintButton label="Imprimir / PDF" /> : null}
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            {!isReadOnly ? (
              <SubmitButton pendingText={isEdit ? "Guardando cambios…" : "Generando orden…"}>
                {isEdit ? "Guardar cambios" : "Generar orden de trabajo"}
              </SubmitButton>
            ) : null}
          </div>
        </form>
        {orden && printRoot && open
          ? createPortal(
              <section className="print-document order-print-document hidden" aria-hidden="true">
                <header className="flex items-start justify-between gap-6 rounded-2xl bg-slate-900 p-6 text-white">
                  <div className="flex items-center gap-4">
                    {empresa?.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={empresa.logoUrl}
                        alt=""
                        className="size-16 rounded-xl bg-white object-contain p-1.5"
                      />
                    ) : null}
                    <div>
                      <p className="text-xl font-bold tracking-tight">
                        {empresa?.razonSocial ?? "Taller automotriz"}
                      </p>
                      {empresa ? (
                        <div className="mt-1 space-y-0.5 text-xs text-slate-300">
                          <p>RUC {empresa.ruc}</p>
                          <p>{empresa.direccion}</p>
                          <p>
                            {empresa.telefono}
                            {empresa.email ? ` · ${empresa.email}` : ""}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-200">
                      Documento de servicio
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">Orden de trabajo</h1>
                    <p className="mt-1 font-mono text-lg font-semibold">{orden.numeroOt}</p>
                    <span className="mt-2 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                      {ESTADO_ORDEN[orden.estado]?.label ?? orden.estado}
                    </span>
                  </div>
                </header>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <section className="rounded-xl border border-slate-200 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                      Información del cliente
                    </p>
                    <p className="mt-2 text-base font-semibold">{cliente?.nombre ?? "—"}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {cliente?.tipoDocumento ?? "Documento"}: {cliente?.documento ?? "—"}
                    </p>
                    {cliente?.telefono ? (
                      <p className="mt-1 text-xs text-slate-600">Teléfono: {cliente.telefono}</p>
                    ) : null}
                    {cliente?.email ? <p className="mt-1 text-xs text-slate-600">{cliente.email}</p> : null}
                    {cliente?.direccion ? (
                      <p className="mt-1 text-xs text-slate-600">{cliente.direccion}</p>
                    ) : null}
                  </section>
                  <section className="rounded-xl border border-slate-200 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Vehículo</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="text-base font-semibold">
                        {vehiculo ? `${vehiculo.marca} ${vehiculo.modelo}` : "—"}
                      </p>
                      <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-white">
                        {vehiculo?.placa ?? "—"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Año {vehiculo?.anio ?? "—"}
                      {vehiculo?.color ? ` · ${vehiculo.color}` : ""}
                    </p>
                    {vehiculo?.vinChasis ? (
                      <p className="mt-1 font-mono text-[10px] text-slate-500">VIN {vehiculo.vinChasis}</p>
                    ) : null}
                    {vehiculo?.kilometrajeActual ? (
                      <p className="mt-1 text-xs text-slate-600">
                        Kilometraje: {vehiculo.kilometrajeActual.toLocaleString("es-PE")} km
                      </p>
                    ) : null}
                  </section>
                </div>

                <section className="mt-5 rounded-xl border border-slate-200 p-4">
                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Ingreso</p>
                      <p className="mt-1 text-sm font-semibold">
                        {fechaIngreso ? formatDate(new Date(`${fechaIngreso}T12:00:00`)) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Entrega estimada
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {fechaEntrega ? formatDate(new Date(`${fechaEntrega}T12:00:00`)) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Registrada</p>
                      <p className="mt-1 text-sm font-semibold">{orden.fechaRegistro}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Cotización origen
                      </p>
                      <p className="mt-1 text-sm font-semibold">{orden.cotizacionCodigo ?? "—"}</p>
                    </div>
                  </div>
                </section>

                <table className="mt-6 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-y-2 border-slate-300 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 pr-3">Tipo</th>
                      <th className="py-2.5 pr-3">Descripción</th>
                      <th className="py-2.5 pr-3">Asignado / unidad</th>
                      <th className="py-2.5 pr-3 text-right">Cant.</th>
                      <th className="py-2.5 pr-3 text-right">P. unitario</th>
                      <th className="py-2.5 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printLines.map((line, index) => (
                      <tr key={`${line.tipo}-${index}`} className="border-b border-slate-200">
                        <td className="py-2.5 pr-3 text-xs text-slate-500">{line.tipo}</td>
                        <td className="py-2.5 pr-3 font-medium">{line.descripcion}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-600">{line.detalle}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{line.cantidad}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{money(line.precioUnitario)}</td>
                        <td className="py-2.5 text-right font-medium tabular-nums">
                          {money(line.cantidad * line.precioUnitario)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-5 flex items-start justify-between gap-8">
                  <div className="max-w-[55%]">
                    {observaciones ? (
                      <section className="rounded-xl bg-slate-50 p-4">
                        <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Observaciones
                        </h2>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                          {observaciones}
                        </p>
                      </section>
                    ) : null}
                  </div>
                  <section className="w-72 rounded-xl bg-slate-50 p-4">
                    <div className="flex justify-between py-1 text-xs text-slate-600">
                      <span>Subtotal</span>
                      <span>{money(totals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between py-1 text-xs text-slate-600">
                      <span>Descuento</span>
                      <span>−{money(totals.descuento)}</span>
                    </div>
                    <div className="flex justify-between py-1 text-xs text-slate-600">
                      <span>Base imponible</span>
                      <span>{money(totals.subtotal - totals.descuento)}</span>
                    </div>
                    <div className="flex justify-between py-1 text-xs text-slate-600">
                      <span>IGV (18%)</span>
                      <span>{money(totals.igv)}</span>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-slate-300 pt-3 text-base font-bold">
                      <span>Total</span>
                      <span>{money(totals.total)}</span>
                    </div>
                    <div className="mt-3 flex justify-between text-xs text-slate-600">
                      <span>Adelanto</span>
                      <span>{money(Number(adelanto) || 0)}</span>
                    </div>
                    <div className="mt-1 flex justify-between text-sm font-semibold">
                      <span>Saldo pendiente</span>
                      <span>{money(Math.max(0, totals.total - (Number(adelanto) || 0)))}</span>
                    </div>
                  </section>
                </div>

                <footer className="mt-12 grid grid-cols-2 gap-16 px-8 text-center">
                  <div className="border-t border-slate-400 pt-2">
                    <p className="text-xs font-semibold">Recepción del cliente</p>
                    <p className="mt-1 text-[10px] text-slate-500">Nombre y firma</p>
                  </div>
                  <div className="border-t border-slate-400 pt-2">
                    <p className="text-xs font-semibold">Responsable del taller</p>
                    <p className="mt-1 text-[10px] text-slate-500">Nombre y firma</p>
                  </div>
                </footer>
              </section>,
              printRoot,
            )
          : null}
      </Modal>
    </>
  );
}
