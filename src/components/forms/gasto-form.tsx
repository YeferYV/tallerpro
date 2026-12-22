"use client";

import { useEffect, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { DatePicker } from "@/components/ui/date-picker";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createGasto, pagarDestajo } from "@/lib/actions/gastos";
import { useModalAction } from "@/components/forms/use-modal-action";
import { CATEGORIA_GASTO_LABEL, money, toDateInput } from "@/lib/format";

export function GastoFormModal({
  personal,
  ordenes,
}: {
  personal: { id: string; nombre: string }[];
  ordenes: { id: string; numeroOt: string; cliente: string }[];
}) {
  const { open, setOpen, state, formAction } = useModalAction(createGasto);
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus className="size-4" /> Registrar gasto
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar gasto"
        description="Registra una salida de caja del taller."
        size="md"
      >
        <form action={formAction} className="space-y-5">
          <FormFeedback state={state} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="fecha">
                Fecha
              </label>
              <DatePicker
                id="fecha"
                name="fecha"
                defaultValue={toDateInput(new Date())}
                className="input"
              />
              <FieldError errors={errors.fecha} />
            </div>
            <div>
              <label className="field-label" htmlFor="monto">
                Monto (S/)
              </label>
              <input
                id="monto"
                name="monto"
                type="number"
                step="0.01"
                min="0"
                placeholder="450.00"
                className="input"
              />
              <FieldError errors={errors.monto} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="concepto">
                Concepto
              </label>
              <input
                id="concepto"
                name="concepto"
                placeholder="Ej. Alquiler del local"
                className="input"
              />
              <FieldError errors={errors.concepto} />
            </div>
            <div>
              <label className="field-label" htmlFor="categoria">
                Categoría
              </label>
              <select id="categoria" name="categoria" defaultValue="OTROS" className="select">
                {Object.entries(CATEGORIA_GASTO_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.categoria} />
            </div>
            <div>
              <label className="field-label" htmlFor="tipo">
                Tipo de costo
              </label>
              <select id="tipo" name="tipo" defaultValue="VARIABLE" className="select">
                <option value="FIJO">Fijo</option>
                <option value="VARIABLE">Variable</option>
              </select>
              <FieldError errors={errors.tipo} />
            </div>
            <div>
              <label className="field-label" htmlFor="medioPago">
                Medio de pago
              </label>
              <select
                id="medioPago"
                name="medioPago"
                defaultValue="TRANSFERENCIA_BANCARIA"
                className="select"
              >
                <option value="TRANSFERENCIA_BANCARIA">Transferencia bancaria</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="YAPE_PLIN">Yape / Plin</option>
                <option value="TARJETA_DEBITO_CREDITO">Tarjeta débito/crédito</option>
              </select>
              <FieldError errors={errors.medioPago} />
            </div>
            <div>
              <label className="field-label" htmlFor="estado">
                Estado
              </label>
              <select id="estado" name="estado" defaultValue="PAGADO" className="select">
                <option value="PAGADO">Pagado</option>
                <option value="PENDIENTE">Pendiente</option>
              </select>
              <FieldError errors={errors.estado} />
            </div>
            <div>
              <label className="field-label" htmlFor="personalId">
                Colaborador (opcional)
              </label>
              <select id="personalId" name="personalId" defaultValue="" className="select">
                <option value="">No aplica</option>
                {personal.map((persona) => (
                  <option key={persona.id} value={persona.id}>
                    {persona.nombre}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.personalId} />
            </div>
            <div>
              <label className="field-label" htmlFor="ordenId">
                Orden de trabajo (opcional)
              </label>
              <select id="ordenId" name="ordenId" defaultValue="" className="select">
                <option value="">Gasto general</option>
                {ordenes.map((orden) => (
                  <option key={orden.id} value={orden.id}>
                    {orden.numeroOt} · {orden.cliente}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.ordenId} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="observaciones">
                Observaciones
              </label>
              <textarea id="observaciones" name="observaciones" className="textarea" rows={2} />
              <FieldError errors={errors.observaciones} />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>Registrar gasto</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function PagarDestajoModal({
  pendientes,
}: {
  pendientes: { id: string; nombre: string; total: number; cantidad: number }[];
}) {
  const { open, setOpen, state, formAction } = useModalAction(pagarDestajo);
  const [selected, setSelected] = useState(pendientes[0]?.id ?? "");
  const errors = state?.fieldErrors ?? {};
  const selectedData = pendientes.find((persona) => persona.id === selected);

  useEffect(() => {
    if (pendientes.length > 0 && !pendientes.some((persona) => persona.id === selected)) {
      setSelected(pendientes[0].id);
    }
  }, [pendientes, selected]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-secondary"
        disabled={pendientes.length === 0}
      >
        <Wallet className="size-4" /> Pagar personal
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Liquidación de destajos"
        description="Paga los servicios pendientes de órdenes finalizadas o entregadas."
        size="md"
      >
        <form action={formAction} className="space-y-5">
          <FormFeedback state={state} />
          {pendientes.length === 0 ? (
            <p className="rounded-lg bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
              No hay destajos pendientes de liquidación.
            </p>
          ) : (
            <>
              <div>
                <label className="field-label" htmlFor="personalId">
                  Técnico / colaborador
                </label>
                <select
                  id="personalId"
                  name="personalId"
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                  className="select"
                >
                  {pendientes.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {persona.nombre} · {persona.cantidad} servicio(s)
                    </option>
                  ))}
                </select>
                <FieldError errors={errors.personalId} />
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface/70 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant">Servicios por liquidar</span>
                  <span className="font-medium">{selectedData?.cantidad ?? 0}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">Total a pagar</span>
                  <span className="text-xl font-bold tabular-nums text-on-surface">
                    {money(selectedData?.total ?? 0)}
                  </span>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="medioPago">
                  Medio de pago
                </label>
                <select
                  id="medioPago"
                  name="medioPago"
                  defaultValue="TRANSFERENCIA_BANCARIA"
                  className="select"
                >
                  <option value="TRANSFERENCIA_BANCARIA">Transferencia bancaria</option>
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="YAPE_PLIN">Yape / Plin</option>
                  <option value="TARJETA_DEBITO_CREDITO">Tarjeta débito/crédito</option>
                </select>
                <FieldError errors={errors.medioPago} />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton pendingText="Procesando pago…">Confirmar pago</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
