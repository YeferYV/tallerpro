"use client";

import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { DatePicker } from "@/components/ui/date-picker";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createPersonal, updatePersonal } from "@/lib/actions/personal";
import { useModalAction } from "@/components/forms/use-modal-action";
import { toDateInput } from "@/lib/format";

export type PersonalEditable = {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  telefono: string;
  fechaNacimiento: string;
  direccion: string | null;
  modalidadPago: string;
  activo: boolean;
};

const CARGOS = [
  "Planchador",
  "Pintor",
  "Pulidor",
  "Mecánico Integral",
  "Desabollador",
  "Jefe de Taller",
  "Ayudante",
  "Detailing",
];

export function PersonalFormModal({ personal }: { personal?: PersonalEditable }) {
  const isEdit = Boolean(personal);
  const { open, setOpen, state, formAction } = useModalAction(
    isEdit ? updatePersonal : createPersonal,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={isEdit ? "btn-icon" : "btn btn-primary"}
        title={isEdit ? "Editar colaborador" : undefined}
        aria-label={isEdit ? "Editar colaborador" : undefined}
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Registrar personal"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Editar colaborador" : "Registrar nuevo colaborador"}
        description="Datos laborales, especialidad y modalidad de pago."
        size="md"
      >
        <form action={formAction} className="space-y-5">
          {personal ? <input type="hidden" name="id" value={personal.id} /> : null}
          <FormFeedback state={state} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="tipoDocumento">
                Tipo de documento
              </label>
              <select
                id="tipoDocumento"
                name="tipoDocumento"
                defaultValue={personal?.tipoDocumento ?? "DNI"}
                className="select"
              >
                <option value="DNI">DNI</option>
                <option value="CE">CE</option>
                <option value="PTP">PTP</option>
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
                defaultValue={personal?.numeroDocumento}
                placeholder="46892301"
                className="input font-mono"
              />
              <FieldError errors={errors.numeroDocumento} />
            </div>
            <div>
              <label className="field-label" htmlFor="nombres">
                Nombres
              </label>
              <input
                id="nombres"
                name="nombres"
                defaultValue={personal?.nombres}
                placeholder="Manuel Antonio"
                className="input"
              />
              <FieldError errors={errors.nombres} />
            </div>
            <div>
              <label className="field-label" htmlFor="apellidos">
                Apellidos
              </label>
              <input
                id="apellidos"
                name="apellidos"
                defaultValue={personal?.apellidos}
                placeholder="Rivas Vega"
                className="input"
              />
              <FieldError errors={errors.apellidos} />
            </div>
            <div>
              <label className="field-label" htmlFor="cargo">
                Cargo / Especialidad
              </label>
              <input
                id="cargo"
                name="cargo"
                list="cargos-sugeridos"
                defaultValue={personal?.cargo}
                placeholder="Planchador"
                className="input"
              />
              <datalist id="cargos-sugeridos">
                {CARGOS.map((cargo) => (
                  <option key={cargo} value={cargo} />
                ))}
              </datalist>
              <FieldError errors={errors.cargo} />
            </div>
            <div>
              <label className="field-label" htmlFor="telefono">
                Teléfono
              </label>
              <input
                id="telefono"
                name="telefono"
                defaultValue={personal?.telefono}
                placeholder="+51 987 111 222"
                className="input"
              />
              <FieldError errors={errors.telefono} />
            </div>
            <div>
              <label className="field-label" htmlFor="fechaNacimiento">
                Fecha de nacimiento
              </label>
              <DatePicker
                id="fechaNacimiento"
                name="fechaNacimiento"
                defaultValue={personal ? toDateInput(personal.fechaNacimiento) : ""}
                className="input"
              />
              <FieldError errors={errors.fechaNacimiento} />
            </div>
            <div>
              <label className="field-label" htmlFor="modalidadPago">
                Modalidad de pago
              </label>
              <select
                id="modalidadPago"
                name="modalidadPago"
                defaultValue={personal?.modalidadPago ?? "DESTAJO"}
                className="select"
              >
                <option value="PLANILLA">Planilla</option>
                <option value="DESTAJO">Destajo</option>
                <option value="MIXTO">Mixto</option>
              </select>
              <FieldError errors={errors.modalidadPago} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="direccion">
                Dirección
              </label>
              <input
                id="direccion"
                name="direccion"
                defaultValue={personal?.direccion ?? ""}
                placeholder="Jr. Los Olivos 421, Surco"
                className="input"
              />
              <FieldError errors={errors.direccion} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-on-surface-variant">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={personal?.activo ?? true}
              className="size-4 rounded border-outline-variant text-primary"
            />
            Colaborador activo
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>{isEdit ? "Guardar cambios" : "Registrar colaborador"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
