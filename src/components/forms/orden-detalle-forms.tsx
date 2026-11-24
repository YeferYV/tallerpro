"use client";

import { useMemo, useState } from "react";
import { PackagePlus, Wallet, Wrench } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { useModalAction } from "@/components/forms/use-modal-action";
import { addItemToOrden, addServicioToOrden, updateAdelanto } from "@/lib/actions/ordenes";
import { money, round2 } from "@/lib/format";

export function AdelantoModal({
  ordenId,
  montoAdelanto,
  total,
}: {
  ordenId: string;
  montoAdelanto: number;
  total: number;
}) {
  const { open, setOpen, state, formAction } = useModalAction(updateAdelanto);
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm w-full" onClick={() => setOpen(true)}>
        <Wallet className="size-3.5" /> Registrar adelanto
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Adelanto del cliente"
        description="Actualiza el monto recibido y recalcula el saldo pendiente de la orden."
        size="sm"
      >
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="ordenId" value={ordenId} />
          <FormFeedback state={state} />
          <div>
            <label className="field-label" htmlFor="montoAdelanto">
              Monto del adelanto (S/)
            </label>
            <input
              id="montoAdelanto"
              name="montoAdelanto"
              type="number"
              step="0.01"
              min="0"
              max={total}
              defaultValue={montoAdelanto}
              className="input"
              autoFocus
            />
            <p className="mt-1 text-[11px] text-on-surface-variant">
              El total de la orden es {money(total)}.
            </p>
            <FieldError errors={errors.montoAdelanto} />
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>Guardar adelanto</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

type ServicioOption = {
  id: string;
  codigo: string;
  nombre: string;
  precioBase: number;
  personalDefaultId: string | null;
};

export function AddServicioModal({
  ordenId,
  servicios,
  personal,
}: {
  ordenId: string;
  servicios: ServicioOption[];
  personal: { id: string; nombre: string }[];
}) {
  const { open, setOpen, state, formAction } = useModalAction(addServicioToOrden);
  const errors = state?.fieldErrors ?? {};
  const [servicioId, setServicioId] = useState(servicios[0]?.id ?? "");
  const selected = useMemo(
    () => servicios.find((servicio) => servicio.id === servicioId),
    [servicios, servicioId],
  );
  const [personalId, setPersonalId] = useState(
    servicios[0]?.personalDefaultId ?? personal[0]?.id ?? "",
  );
  const [precio, setPrecio] = useState(servicios[0]?.precioBase ?? 0);
  const [destajo, setDestajo] = useState(round2((servicios[0]?.precioBase ?? 0) * 0.25));
  const [cantidad, setCantidad] = useState(1);

  function selectServicio(id: string) {
    setServicioId(id);
    const servicio = servicios.find((item) => item.id === id);
    if (!servicio) return;
    setPrecio(servicio.precioBase);
    setDestajo(round2(servicio.precioBase * 0.25));
    if (servicio.personalDefaultId) setPersonalId(servicio.personalDefaultId);
  }

  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        <Wrench className="size-3.5" /> Agregar servicio
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Agregar servicio a la orden"
        description="El total, IGV y saldo de la orden se recalculan automáticamente."
        size="md"
      >
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="ordenId" value={ordenId} />
          <FormFeedback state={state} />
          <div>
            <label className="field-label" htmlFor="det-servicio">
              Servicio del catálogo
            </label>
            <select
              id="det-servicio"
              name="servicioId"
              value={servicioId}
              onChange={(event) => selectServicio(event.target.value)}
              className="select"
            >
              {servicios.map((servicio) => (
                <option key={servicio.id} value={servicio.id}>
                  {servicio.codigo} · {servicio.nombre} · {money(servicio.precioBase)}
                </option>
              ))}
            </select>
            <FieldError errors={errors.servicioId} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="det-personal">
                Técnico responsable
              </label>
              <select
                id="det-personal"
                name="personalId"
                value={personalId}
                onChange={(event) => setPersonalId(event.target.value)}
                className="select"
              >
                {personal.map((persona) => (
                  <option key={persona.id} value={persona.id}>
                    {persona.nombre}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.personalId} />
            </div>
            <div>
              <label className="field-label" htmlFor="det-cantidad">
                Cantidad
              </label>
              <input
                id="det-cantidad"
                name="cantidad"
                type="number"
                min={1}
                value={cantidad}
                onChange={(event) => setCantidad(Math.max(1, Number(event.target.value)))}
                className="input"
              />
              <FieldError errors={errors.cantidad} />
            </div>
            <div>
              <label className="field-label" htmlFor="det-precio">
                Precio unitario (S/)
              </label>
              <input
                id="det-precio"
                name="precioUnitario"
                type="number"
                min={0}
                step="0.01"
                value={precio}
                onChange={(event) => setPrecio(Number(event.target.value))}
                className="input"
              />
              <FieldError errors={errors.precioUnitario} />
            </div>
            <div>
              <label className="field-label" htmlFor="det-destajo">
                Destajo del técnico (S/)
              </label>
              <input
                id="det-destajo"
                name="montoDestajo"
                type="number"
                min={0}
                step="0.01"
                value={destajo}
                onChange={(event) => setDestajo(Number(event.target.value))}
                className="input"
              />
              <FieldError errors={errors.montoDestajo} />
            </div>
          </div>
          {selected ? (
            <p className="rounded-lg bg-surface px-3 py-2 text-xs text-on-surface-variant">
              Agregarás <strong className="text-on-surface">{selected.nombre}</strong> por un importe de{" "}
              <strong className="text-on-surface">{money(precio * cantidad)}</strong> más IGV.
            </p>
          ) : null}
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>Agregar servicio</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

type ItemOption = {
  id: string;
  codigoSku: string;
  descripcion: string;
  precioVenta: number;
  unidadMedida: string;
  stockActual: number;
};

export function AddItemModal({ ordenId, items }: { ordenId: string; items: ItemOption[] }) {
  const { open, setOpen, state, formAction } = useModalAction(addItemToOrden);
  const errors = state?.fieldErrors ?? {};
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const selected = useMemo(() => items.find((item) => item.id === itemId), [items, itemId]);
  const [precio, setPrecio] = useState(items[0]?.precioVenta ?? 0);
  const [cantidad, setCantidad] = useState(1);

  function selectItem(id: string) {
    setItemId(id);
    const item = items.find((current) => current.id === id);
    if (item) {
      setPrecio(item.precioVenta);
      setCantidad(1);
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => setOpen(true)}
        disabled={items.length === 0}
      >
        <PackagePlus className="size-3.5" /> Agregar material
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Agregar material a la orden"
        description="El stock del almacén se descuenta al confirmar el consumo."
        size="md"
      >
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="ordenId" value={ordenId} />
          <FormFeedback state={state} />
          <div>
            <label className="field-label" htmlFor="det-item">
              Material o repuesto
            </label>
            <select
              id="det-item"
              name="itemId"
              value={itemId}
              onChange={(event) => selectItem(event.target.value)}
              className="select"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.codigoSku} · {item.descripcion} · stock {item.stockActual} {item.unidadMedida}
                </option>
              ))}
            </select>
            <FieldError errors={errors.itemId} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="det-item-cantidad">
                Cantidad
              </label>
              <input
                id="det-item-cantidad"
                name="cantidad"
                type="number"
                min={1}
                max={selected?.stockActual ?? 1}
                value={cantidad}
                onChange={(event) => setCantidad(Math.max(1, Number(event.target.value)))}
                className="input"
              />
              <FieldError errors={errors.cantidad} />
            </div>
            <div>
              <label className="field-label" htmlFor="det-item-precio">
                Precio unitario (S/)
              </label>
              <input
                id="det-item-precio"
                name="precioUnitario"
                type="number"
                min={0}
                step="0.01"
                value={precio}
                onChange={(event) => setPrecio(Number(event.target.value))}
                className="input"
              />
              <FieldError errors={errors.precioUnitario} />
            </div>
          </div>
          {selected ? (
            <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 text-xs text-on-surface-variant">
              <span>
                Disponible: <strong className="text-on-surface">{selected.stockActual} {selected.unidadMedida}</strong>
              </span>
              <span>
                Importe:{" "}
                <strong className="text-on-surface">{money(precio * cantidad)}</strong>
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton pendingText="Agregando…">Agregar material</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function OrdenAccionesRapidas({
  ordenId,
  montoAdelanto,
  total,
  servicios,
  personal,
  items,
}: {
  ordenId: string;
  montoAdelanto: number;
  total: number;
  servicios: ServicioOption[];
  personal: { id: string; nombre: string }[];
  items: ItemOption[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <AdelantoModal ordenId={ordenId} montoAdelanto={montoAdelanto} total={total} />
      <AddServicioModal ordenId={ordenId} servicios={servicios} personal={personal} />
      <AddItemModal ordenId={ordenId} items={items} />
    </div>
  );
}
