"use client";

import { useMemo, useState } from "react";
import { Plus, ShoppingCart, Trash2, Wrench } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createOrden } from "@/lib/actions/ordenes";
import { useModalAction } from "@/components/forms/use-modal-action";
import { useOrderDraftStore } from "@/stores/order-draft-store";
import { calcTotals, money, toDateInput } from "@/lib/format";
import { cn } from "@/lib/cn";

export type OrderFormCliente = {
  id: string;
  nombre: string;
  documento: string;
  vehiculos: { id: string; placa: string; marca: string; modelo: string; anio: number }[];
};

type Props = {
  clientes: OrderFormCliente[];
  servicios: {
    id: string;
    codigo: string;
    nombre: string;
    precioBase: number;
    personalDefaultId: string | null;
  }[];
  personal: { id: string; nombre: string }[];
  items: {
    id: string;
    codigoSku: string;
    descripcion: string;
    precioVenta: number;
    unidadMedida: string;
    stockActual: number;
  }[];
  bahias: { id: number; codigo: string; nombre: string; estado: string }[];
  defaultOpen?: boolean;
};

export function OrdenFormModal({ clientes, servicios, personal, items, bahias, defaultOpen }: Props) {
  const draft = useOrderDraftStore();
  const { open, setOpen, state, formAction } = useModalAction(createOrden, {
    defaultOpen,
    onSuccess: () => {
      draft.clear();
      setObservaciones("");
      setAdelanto(0);
    },
  });
  const errors = state?.fieldErrors ?? {};

  const [clienteId, setClienteId] = useState(clientes[0]?.id ?? "");
  const cliente = clientes.find((item) => item.id === clienteId);
  const [vehiculoId, setVehiculoId] = useState(cliente?.vehiculos[0]?.id ?? "");
  const [bahiaId, setBahiaId] = useState("");
  const [fechaIngreso, setFechaIngreso] = useState(toDateInput(new Date()));
  const [fechaEntrega, setFechaEntrega] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 4);
    return toDateInput(date);
  });
  const [adelanto, setAdelanto] = useState(0);
  const [observaciones, setObservaciones] = useState("");
  const [serviceId, setServiceId] = useState(servicios[0]?.id ?? "");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");

  const totals = useMemo(
    () => calcTotals([...draft.servicios, ...draft.items]),
    [draft.servicios, draft.items],
  );

  const payload = JSON.stringify({
    clienteId,
    vehiculoId,
    bahiaId: bahiaId ? Number(bahiaId) : undefined,
    fechaIngreso,
    fechaEntregaEstimada: fechaEntrega,
    montoAdelanto: Number(adelanto) || 0,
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

  const selectedService = servicios.find((servicio) => servicio.id === serviceId);
  const selectedItem = items.find((item) => item.id === itemId);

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
      personalId: selectedService.personalDefaultId ?? personal[0]?.id ?? "",
      cantidad: 1,
      precioUnitario: selectedService.precioBase,
      montoDestajo: Math.round(selectedService.precioBase * 0.25 * 100) / 100,
    });
  }

  function addItem() {
    if (!selectedItem) return;
    draft.addItem({
      itemId: selectedItem.id,
      nombre: selectedItem.descripcion,
      unidad: selectedItem.unidadMedida,
      cantidad: 1,
      precioUnitario: selectedItem.precioVenta,
      stock: selectedItem.stockActual,
    });
  }

  const lineError = errors.lineas?.[0] ?? errors[""]?.[0];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus className="size-4" /> Nueva orden
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Generar orden de trabajo"
        description="Registra el vehículo, los servicios y los materiales de la reparación."
        size="xl"
      >
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="payload" value={payload} />
          <FormFeedback state={state} />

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
              <input
                id="fechaIngreso"
                type="date"
                value={fechaIngreso}
                onChange={(event) => setFechaIngreso(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="fechaEntrega">
                Entrega estimada
              </label>
              <input
                id="fechaEntrega"
                type="date"
                value={fechaEntrega}
                onChange={(event) => setFechaEntrega(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="bahia">
                Bahía de trabajo
              </label>
              <select
                id="bahia"
                value={bahiaId}
                onChange={(event) => setBahiaId(event.target.value)}
                className="select"
              >
                <option value="">Sin asignar</option>
                {bahias.map((bahia) => (
                  <option key={bahia.id} value={bahia.id}>
                    {bahia.codigo} · {bahia.nombre}
                    {bahia.estado === "OCUPADA" ? " (ocupada)" : ""}
                  </option>
                ))}
              </select>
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
                  {servicios.map((servicio) => (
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
                  {items.map((item) => (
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
                          {personal.map((persona) => (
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

          <div className={cn("flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant pt-4")}>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton pendingText="Generando orden…">Generar orden de trabajo</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
