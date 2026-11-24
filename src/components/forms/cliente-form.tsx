"use client";

import { useRef } from "react";
import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createCliente, updateCliente } from "@/lib/actions/clientes";
import { useModalAction } from "@/components/forms/use-modal-action";
import { cn } from "@/lib/cn";

export type ClienteEditable = {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  nombreRazonSocial: string;
  telefono: string;
  email: string | null;
  direccion: string | null;
  aseguradoraConvenio: string | null;
};

const TIPOS = ["DNI", "RUC", "CE", "PASAPORTE"];

export function ClienteFormModal({
  cliente,
  variant = "create",
  defaultOpen = false,
}: {
  cliente?: ClienteEditable;
  variant?: "create" | "edit";
  defaultOpen?: boolean;
}) {
  const isEdit = variant === "edit" && cliente;
  const { open, setOpen, state, formAction } = useModalAction(
    isEdit ? updateCliente : createCliente,
    { defaultOpen },
  );
  const errors = state?.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          isEdit
            ? "btn-icon"
            : "btn btn-primary",
        )}
        title={isEdit ? "Editar cliente" : undefined}
        aria-label={isEdit ? "Editar cliente" : undefined}
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Registrar cliente"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Editar cliente" : "Registrar nuevo cliente"}
        description={
          isEdit
            ? "Actualiza los datos de contacto y facturación del cliente."
            : "Registra los datos del cliente y, opcionalmente, su primer vehículo."
        }
        size="lg"
      >
        <form ref={formRef} action={formAction} className="space-y-5">
          {cliente ? <input type="hidden" name="id" value={cliente.id} /> : null}
          <FormFeedback state={state} />

          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Datos del cliente
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="tipoDocumento">
                  Tipo de documento
                </label>
                <select
                  id="tipoDocumento"
                  name="tipoDocumento"
                  defaultValue={cliente?.tipoDocumento ?? "DNI"}
                  className="select"
                >
                  {TIPOS.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
                <FieldError errors={errors.tipoDocumento} />
              </div>
              <div>
                <label className="field-label" htmlFor="numeroDocumento">
                  Número de documento
                </label>
                <input
                  id="numeroDocumento"
                  name="numeroDocumento"
                  defaultValue={cliente?.numeroDocumento}
                  placeholder="Ej. 45892134 o 20601234567"
                  className="input"
                />
                <FieldError errors={errors.numeroDocumento} />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="nombreRazonSocial">
                  Nombre y apellidos / Razón social
                </label>
                <input
                  id="nombreRazonSocial"
                  name="nombreRazonSocial"
                  defaultValue={cliente?.nombreRazonSocial}
                  placeholder="Ej. Juan Carlos Pérez Mendoza"
                  className="input"
                />
                <FieldError errors={errors.nombreRazonSocial} />
              </div>
              <div>
                <label className="field-label" htmlFor="telefono">
                  Teléfono / WhatsApp
                </label>
                <input
                  id="telefono"
                  name="telefono"
                  defaultValue={cliente?.telefono}
                  placeholder="+51 999 999 999"
                  className="input"
                />
                <FieldError errors={errors.telefono} />
              </div>
              <div>
                <label className="field-label" htmlFor="email">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={cliente?.email ?? ""}
                  placeholder="cliente@correo.pe"
                  className="input"
                />
                <FieldError errors={errors.email} />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="direccion">
                  Dirección fiscal o particular
                </label>
                <input
                  id="direccion"
                  name="direccion"
                  defaultValue={cliente?.direccion ?? ""}
                  placeholder="Av. Los Héroes 1120, San Juan de Miraflores"
                  className="input"
                />
                <FieldError errors={errors.direccion} />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="aseguradoraConvenio">
                  Aseguradora / Convenio
                </label>
                <input
                  id="aseguradoraConvenio"
                  name="aseguradoraConvenio"
                  defaultValue={cliente?.aseguradoraConvenio ?? ""}
                  placeholder="Pacífico, Rímac, La Positiva o Particular"
                  className="input"
                />
                <FieldError errors={errors.aseguradoraConvenio} />
              </div>
            </div>
          </div>

          {!isEdit ? (
            <div className="rounded-xl border border-outline-variant bg-surface/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Primer vehículo <span className="font-normal normal-case tracking-normal">(opcional)</span>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="field-label" htmlFor="placa">
                    Placa
                  </label>
                  <input id="placa" name="placa" placeholder="ABC-123" className="input uppercase" />
                  <FieldError errors={errors.placa} />
                </div>
                <div>
                  <label className="field-label" htmlFor="marca">
                    Marca
                  </label>
                  <input id="marca" name="marca" placeholder="Toyota" className="input" />
                  <FieldError errors={errors.marca} />
                </div>
                <div>
                  <label className="field-label" htmlFor="modelo">
                    Modelo
                  </label>
                  <input id="modelo" name="modelo" placeholder="Hilux 4x4" className="input" />
                  <FieldError errors={errors.modelo} />
                </div>
                <div>
                  <label className="field-label" htmlFor="anioFabricacion">
                    Año
                  </label>
                  <input
                    id="anioFabricacion"
                    name="anioFabricacion"
                    type="number"
                    min={1950}
                    max={2100}
                    placeholder="2022"
                    className="input"
                  />
                  <FieldError errors={errors.anioFabricacion} />
                </div>
                <div>
                  <label className="field-label" htmlFor="color">
                    Color
                  </label>
                  <input id="color" name="color" placeholder="Gris plata" className="input" />
                  <FieldError errors={errors.color} />
                </div>
                <div>
                  <label className="field-label" htmlFor="kilometrajeActual">
                    Kilometraje
                  </label>
                  <input
                    id="kilometrajeActual"
                    name="kilometrajeActual"
                    type="number"
                    min={0}
                    placeholder="84000"
                    className="input"
                  />
                  <FieldError errors={errors.kilometrajeActual} />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-on-surface-variant">
                Si registras la placa, completa marca, modelo, año y color.
              </p>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>{isEdit ? "Guardar cambios" : "Registrar cliente"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
