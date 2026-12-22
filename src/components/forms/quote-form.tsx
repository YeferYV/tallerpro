"use client";

import { useMemo, useState } from "react";
import { Eye, Plus, ShoppingCart, Trash2, Wrench } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { DatePicker } from "@/components/ui/date-picker";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createCotizacion, updateCotizacion } from "@/lib/actions/cotizaciones";
import { useModalAction } from "@/components/forms/use-modal-action";
import { useQuoteDraftStore } from "@/stores/quote-draft-store";
import { calcTotals, money, toDateInput } from "@/lib/format";
import type { OrderFormCliente } from "@/components/forms/order-form";

type Props = {
  clientes: OrderFormCliente[];
  servicios: { id: string; codigo: string; nombre: string; precioBase: number }[];
  items: { id: string; codigoSku: string; descripcion: string; precioVenta: number; unidadMedida: string }[];
  cotizacion?: {
    id: string;
    codigo: string;
    clienteId: string;
    vehiculoId: string;
    fechaVigencia: string;
    estado: string;
    notas: string | null;
    detalles: {
      tipo: string;
      servicioId: string | null;
      itemId: string | null;
      descripcion: string;
      cantidad: number;
      precioUnitario: number;
    }[];
  };
  defaultOpen?: boolean;
};

export function CotizacionFormModal({ clientes, servicios, items, cotizacion, defaultOpen }: Props) {
  const isEdit = Boolean(cotizacion);
  const hasDetachedDetails = cotizacion?.detalles.some(
    (line) => (line.tipo === "SERVICIO" && !line.servicioId) || (line.tipo === "REPUESTO" && !line.itemId),
  ) ?? false;
  const isReadOnly = cotizacion?.estado === "CONVERTIDA_A_OT" || hasDetachedDetails;
  const draft = useQuoteDraftStore();
  const { open, setOpen, state, formAction } = useModalAction(isEdit ? updateCotizacion : createCotizacion, {
    defaultOpen,
    onSuccess: () => draft.clear(),
  });
  const errors = state?.fieldErrors ?? {};

  const [clienteId, setClienteId] = useState(cotizacion?.clienteId ?? clientes[0]?.id ?? "");
  const cliente = clientes.find((item) => item.id === clienteId);
  const [vehiculoId, setVehiculoId] = useState(cotizacion?.vehiculoId ?? cliente?.vehiculos[0]?.id ?? "");
  const [fechaVigencia, setFechaVigencia] = useState(() => {
    if (cotizacion) return cotizacion.fechaVigencia;
    const date = new Date();
    date.setDate(date.getDate() + 10);
    return toDateInput(date);
  });
  const [estado, setEstado] = useState(cotizacion?.estado ?? "BORRADOR");
  const [notas, setNotas] = useState(cotizacion?.notas ?? "");
  const [serviceId, setServiceId] = useState(servicios[0]?.id ?? "");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");

  const totals = useMemo(
    () => calcTotals([...draft.servicios, ...draft.items]),
    [draft.servicios, draft.items],
  );

  const payload = JSON.stringify({
    clienteId,
    vehiculoId,
    fechaVigencia,
    estado,
    notas,
    servicios: draft.servicios.map((line) => ({
      servicioId: line.servicioId,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
    })),
    items: draft.items.map((line) => ({
      itemId: line.itemId,
      cantidad: line.cantidad,
      precioUnitario: line.precioUnitario,
    })),
  });

  const selectedService = servicios.find((servicio) => servicio.id === serviceId);
  const selectedItem = items.find((item) => item.id === itemId);

  function openForm() {
    if (cotizacion) {
      setClienteId(cotizacion.clienteId);
      setVehiculoId(cotizacion.vehiculoId);
      setFechaVigencia(cotizacion.fechaVigencia);
      setEstado(cotizacion.estado);
      setNotas(cotizacion.notas ?? "");
      draft.clear();
      for (const line of cotizacion.detalles) {
        if (line.tipo === "SERVICIO" && line.servicioId) {
          draft.addServicio({
            servicioId: line.servicioId,
            nombre: line.descripcion,
            cantidad: line.cantidad,
            precioUnitario: line.precioUnitario,
          });
        } else if (line.tipo === "REPUESTO" && line.itemId) {
          const item = items.find((candidate) => candidate.id === line.itemId);
          draft.addItem({
            itemId: line.itemId,
            nombre: line.descripcion,
            unidad: item?.unidadMedida ?? "",
            cantidad: line.cantidad,
            precioUnitario: line.precioUnitario,
          });
        }
      }
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openForm}
        className={isEdit ? "btn-icon" : "btn btn-secondary"}
        title={isEdit ? "Ver y editar cotización" : undefined}
        aria-label={cotizacion ? `Ver y editar cotización ${cotizacion.codigo}` : undefined}
      >
        {isEdit ? <Eye className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Nueva cotización"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Editar cotización" : "Registrar nueva cotización"}
        description={
          isReadOnly
            ? hasDetachedDetails
              ? "Esta cotización tiene líneas vinculadas a registros eliminados y solo puede consultarse."
              : "Esta cotización ya está vinculada a una orden de trabajo y solo puede consultarse."
            : isEdit
              ? "Actualiza el cliente, la vigencia, el estado, las notas y las líneas de la cotización."
              : "Prepara una proforma con servicios y materiales. Podrás convertirla en OT al autorizarla."
        }
        size="lg"
      >
        <form action={formAction} className="space-y-5">
          {cotizacion ? <input type="hidden" name="id" value={cotizacion.id} /> : null}
          <input type="hidden" name="payload" value={payload} />
          <FormFeedback state={state} />
          {isReadOnly && hasDetachedDetails ? (
            <div className="rounded-lg bg-surface px-3 py-2 text-xs text-on-surface-variant">
              <p>Estas líneas no se pueden editar porque su registro de catálogo fue eliminado:</p>
              <ul className="mt-1 list-inside list-disc">
                {cotizacion?.detalles
                  .filter((line) => (line.tipo === "SERVICIO" && !line.servicioId) || (line.tipo === "REPUESTO" && !line.itemId))
                  .map((line, index) => (
                    <li key={`${line.tipo}-${index}`}>
                      {line.descripcion} — {line.cantidad} × {money(line.precioUnitario)}
                    </li>
                  ))}
              </ul>
            </div>
          ) : isReadOnly ? (
            <p className="rounded-lg bg-surface px-3 py-2 text-xs text-on-surface-variant">
              Cotización convertida: los datos ya no se pueden modificar.
            </p>
          ) : null}
          <fieldset disabled={isReadOnly} className="contents">

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="cot-cliente">
                Cliente
              </label>
              <select
                id="cot-cliente"
                value={clienteId}
                onChange={(event) => {
                  setClienteId(event.target.value);
                  const next = clientes.find((item) => item.id === event.target.value);
                  setVehiculoId(next?.vehiculos[0]?.id ?? "");
                }}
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
              <label className="field-label" htmlFor="cot-vehiculo">
                Vehículo
              </label>
              <select
                id="cot-vehiculo"
                value={vehiculoId}
                onChange={(event) => setVehiculoId(event.target.value)}
                className="select"
              >
                {cliente?.vehiculos.length ? (
                  cliente.vehiculos.map((vehiculo) => (
                    <option key={vehiculo.id} value={vehiculo.id}>
                      {vehiculo.placa} · {vehiculo.marca} {vehiculo.modelo}
                    </option>
                  ))
                ) : (
                  <option value="">Sin vehículos registrados</option>
                )}
              </select>
              <FieldError errors={errors.vehiculoId} />
            </div>
            <div>
              <label className="field-label" htmlFor="cot-vigencia">
                Vigencia de precios
              </label>
              <DatePicker
                id="cot-vigencia"
                value={fechaVigencia}
                onChange={setFechaVigencia}
                className="input"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="cot-estado">
                Estado
              </label>
              <select
                id="cot-estado"
                value={estado}
                onChange={(event) => setEstado(event.target.value)}
                className="select"
              >
                <option value="BORRADOR">Borrador</option>
                <option value="AUTORIZADA">Autorizada</option>
                {isEdit ? <option value="RECHAZADA">Rechazada</option> : null}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant">
            <div className="grid gap-3 border-b border-outline-variant p-4 sm:grid-cols-2">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="field-label" htmlFor="cot-servicio">
                    Servicio
                  </label>
                  <select
                    id="cot-servicio"
                    value={serviceId}
                    onChange={(event) => setServiceId(event.target.value)}
                    className="select h-9"
                  >
                    {servicios.map((servicio) => (
                      <option key={servicio.id} value={servicio.id}>
                        {servicio.codigo} · {servicio.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    if (!selectedService) return;
                    draft.addServicio({
                      servicioId: selectedService.id,
                      nombre: selectedService.nombre,
                      cantidad: 1,
                      precioUnitario: selectedService.precioBase,
                    });
                  }}
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="field-label" htmlFor="cot-item">
                    Material
                  </label>
                  <select
                    id="cot-item"
                    value={itemId}
                    onChange={(event) => setItemId(event.target.value)}
                    className="select h-9"
                  >
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.codigoSku} · {item.descripcion}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    if (!selectedItem) return;
                    draft.addItem({
                      itemId: selectedItem.id,
                      nombre: selectedItem.descripcion,
                      unidad: selectedItem.unidadMedida,
                      cantidad: 1,
                      precioUnitario: selectedItem.precioVenta,
                    });
                  }}
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <Wrench className="size-3.5" /> Servicios
              </p>
              {draft.servicios.length === 0 ? (
                <p className="rounded-lg bg-surface py-2 text-center text-xs text-on-surface-variant">
                  Sin servicios agregados
                </p>
              ) : (
                draft.servicios.map((line) => (
                  <div key={line.key} className="grid grid-cols-[1fr_70px_100px_32px] items-center gap-2">
                    <span className="truncate text-xs font-medium">{line.nombre}</span>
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
                    <button
                      type="button"
                      onClick={() => draft.removeServicio(line.key)}
                      className="btn-icon size-8 hover:bg-red-50 hover:text-danger"
                      aria-label="Quitar"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))
              )}
              <p className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <ShoppingCart className="size-3.5" /> Materiales
              </p>
              {draft.items.length === 0 ? (
                <p className="rounded-lg bg-surface py-2 text-center text-xs text-on-surface-variant">
                  Sin materiales agregados
                </p>
              ) : (
                draft.items.map((line) => (
                  <div key={line.key} className="grid grid-cols-[1fr_70px_100px_32px] items-center gap-2">
                    <span className="truncate text-xs font-medium">
                      {line.nombre} <span className="text-on-surface-variant">({line.unidad})</span>
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.cantidad}
                      onChange={(event) =>
                        draft.updateItem(line.key, { cantidad: Math.max(1, Number(event.target.value)) })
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
                    <button
                      type="button"
                      onClick={() => draft.removeItem(line.key)}
                      className="btn-icon size-8 hover:bg-red-50 hover:text-danger"
                      aria-label="Quitar"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))
              )}
              {errors.lineas?.[0] ? <p className="field-error">{errors.lineas[0]}</p> : null}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="cot-notas">
              Notas y condiciones
            </label>
            <textarea
              id="cot-notas"
              value={notas}
              onChange={(event) => setNotas(event.target.value)}
              className="textarea"
              rows={2}
              placeholder="Precios sujetos a evaluación final…"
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
          </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            {!isReadOnly ? (
              <SubmitButton>{isEdit ? "Guardar cambios" : "Guardar cotización"}</SubmitButton>
            ) : null}
          </div>
        </form>
      </Modal>
    </>
  );
}
