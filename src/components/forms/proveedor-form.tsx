"use client";

import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createProveedor, updateProveedor } from "@/lib/actions/proveedores";
import { useModalAction } from "@/components/forms/use-modal-action";

export type ProveedorEditable = {
  id: string;
  ruc: string;
  razonSocial: string;
  contactoNombre: string | null;
  telefono: string;
  email: string | null;
  categoriaSuministro: string;
  diasCredito: number;
};

export function ProveedorFormModal({ proveedor }: { proveedor?: ProveedorEditable }) {
  const isEdit = Boolean(proveedor);
  const { open, setOpen, state, formAction } = useModalAction(
    isEdit ? updateProveedor : createProveedor,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={isEdit ? "btn-icon" : "btn btn-primary"}
        title={isEdit ? "Editar proveedor" : undefined}
        aria-label={isEdit ? "Editar proveedor" : undefined}
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Registrar proveedor"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Editar proveedor" : "Registrar nuevo proveedor"}
        description="Datos comerciales y condiciones de crédito del suministro."
        size="md"
      >
        <form action={formAction} className="space-y-5">
          {proveedor ? <input type="hidden" name="id" value={proveedor.id} /> : null}
          <FormFeedback state={state} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="ruc">
                RUC
              </label>
              <input
                id="ruc"
                name="ruc"
                defaultValue={proveedor?.ruc}
                placeholder="20551234891"
                maxLength={11}
                className="input font-mono"
              />
              <FieldError errors={errors.ruc} />
            </div>
            <div>
              <label className="field-label" htmlFor="telefono">
                Teléfono de pedidos
              </label>
              <input
                id="telefono"
                name="telefono"
                defaultValue={proveedor?.telefono}
                placeholder="+51 987 555 101"
                className="input"
              />
              <FieldError errors={errors.telefono} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="razonSocial">
                Razón social
              </label>
              <input
                id="razonSocial"
                name="razonSocial"
                defaultValue={proveedor?.razonSocial}
                placeholder="Importadora y Distribuidora Repuestos Perú S.A.C."
                className="input"
              />
              <FieldError errors={errors.razonSocial} />
            </div>
            <div>
              <label className="field-label" htmlFor="contactoNombre">
                Contacto / Ejecutivo de ventas
              </label>
              <input
                id="contactoNombre"
                name="contactoNombre"
                defaultValue={proveedor?.contactoNombre ?? ""}
                placeholder="Marco Salazar"
                className="input"
              />
              <FieldError errors={errors.contactoNombre} />
            </div>
            <div>
              <label className="field-label" htmlFor="email">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                defaultValue={proveedor?.email ?? ""}
                placeholder="ventas@proveedor.pe"
                className="input"
              />
              <FieldError errors={errors.email} />
            </div>
            <div>
              <label className="field-label" htmlFor="categoriaSuministro">
                Categoría de suministro
              </label>
              <input
                id="categoriaSuministro"
                name="categoriaSuministro"
                defaultValue={proveedor?.categoriaSuministro}
                placeholder="Autopartes, Pinturas, Lubricantes…"
                className="input"
              />
              <FieldError errors={errors.categoriaSuministro} />
            </div>
            <div>
              <label className="field-label" htmlFor="diasCredito">
                Días de crédito
              </label>
              <input
                id="diasCredito"
                name="diasCredito"
                type="number"
                min={0}
                max={365}
                defaultValue={proveedor?.diasCredito ?? 0}
                className="input"
              />
              <FieldError errors={errors.diasCredito} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>{isEdit ? "Guardar cambios" : "Registrar proveedor"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
