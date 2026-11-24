"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { registrarMovimiento } from "@/lib/actions/almacen";
import { useModalAction } from "@/components/forms/use-modal-action";

export function MovimientoFormModal({
  item,
}: {
  item: { id: string; codigoSku: string; descripcion: string; stockActual: number; unidadMedida: string };
}) {
  const { open, setOpen, state, formAction } = useModalAction(registrarMovimiento);
  const errors = state?.fieldErrors ?? {};
  const [tipo, setTipo] = useState("ENTRADA");
  const [cantidad, setCantidad] = useState(1);

  const result =
    tipo === "ENTRADA" || tipo === "DEVOLUCION"
      ? item.stockActual + cantidad
      : tipo === "SALIDA_CONSUMO"
        ? item.stockActual - cantidad
        : cantidad;

  return (
    <>
      <button
        type="button"
        className="btn-icon"
        onClick={() => setOpen(true)}
        title="Registrar movimiento"
        aria-label="Registrar movimiento"
      >
        <ArrowLeftRight className="size-4" />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Movimiento de almacén"
        description={`${item.codigoSku} · ${item.descripcion}`}
        size="sm"
      >
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="itemId" value={item.id} />
          <FormFeedback state={state} />
          <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2.5 text-sm">
            <span className="text-on-surface-variant">Stock actual</span>
            <span className="font-semibold tabular-nums">
              {item.stockActual} {item.unidadMedida}
            </span>
          </div>
          <div>
            <label className="field-label" htmlFor="mov-tipo">
              Tipo de movimiento
            </label>
            <select
              id="mov-tipo"
              name="tipo"
              value={tipo}
              onChange={(event) => setTipo(event.target.value)}
              className="select"
            >
              <option value="ENTRADA">Entrada (compra)</option>
              <option value="SALIDA_CONSUMO">Salida por consumo</option>
              <option value="DEVOLUCION">Devolución</option>
              <option value="AJUSTE">Ajuste de inventario (fija stock)</option>
            </select>
            <FieldError errors={errors.tipo} />
          </div>
          <div>
            <label className="field-label" htmlFor="mov-cantidad">
              Cantidad
            </label>
            <input
              id="mov-cantidad"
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
            <label className="field-label" htmlFor="mov-referencia">
              Referencia
            </label>
            <input
              id="mov-referencia"
              name="referencia"
              placeholder="COMP-001, OT-2026-1001…"
              className="input"
            />
            <FieldError errors={errors.referencia} />
          </div>
          <div>
            <label className="field-label" htmlFor="mov-observacion">
              Observación
            </label>
            <input id="mov-observacion" name="observacion" className="input" />
            <FieldError errors={errors.observacion} />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-900">
            <span>Stock resultante</span>
            <span className="font-bold tabular-nums">
              {Math.max(0, result)} {item.unidadMedida}
            </span>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>Registrar movimiento</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
