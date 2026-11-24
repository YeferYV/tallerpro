"use client";

import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createServicio, updateServicio } from "@/lib/actions/servicios";
import { useModalAction } from "@/components/forms/use-modal-action";

export type ServicioEditable = {
  id: string;
  codigo: string;
  nombre: string;
  especialidad: string;
  descripcion: string | null;
  precioBase: number;
  tiempoEstimadoHoras: number | null;
  personalDefaultId: string | null;
};

const ESPECIALIDADES = [
  "Carrocería y Acabados",
  "Mecánica Integral",
  "Estructural",
  "Detailing",
  "Diagnóstico",
  "Pintura",
  "Planchado",
  "Alineación",
];

export function ServicioFormModal({
  servicio,
  personal,
}: {
  servicio?: ServicioEditable;
  personal: { id: string; nombre: string }[];
}) {
  const isEdit = Boolean(servicio);
  const { open, setOpen, state, formAction } = useModalAction(
    isEdit ? updateServicio : createServicio,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={isEdit ? "btn-icon" : "btn btn-primary"}
        title={isEdit ? "Editar servicio" : undefined}
        aria-label={isEdit ? "Editar servicio" : undefined}
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Registrar servicio"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? `Editar servicio ${servicio?.codigo}` : "Registrar nuevo servicio"}
        description="Define el precio base y el técnico sugerido para la planificación."
        size="md"
      >
        <form action={formAction} className="space-y-5">
          {servicio ? <input type="hidden" name="id" value={servicio.id} /> : null}
          <FormFeedback state={state} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="codigo">
                Código
              </label>
              <input
                id="codigo"
                name="codigo"
                defaultValue={servicio?.codigo ?? ""}
                placeholder="Se genera automáticamente"
                className="input font-mono uppercase"
              />
              <FieldError errors={errors.codigo} />
            </div>
            <div>
              <label className="field-label" htmlFor="especialidad">
                Especialidad
              </label>
              <select
                id="especialidad"
                name="especialidad"
                defaultValue={servicio?.especialidad ?? ESPECIALIDADES[0]}
                className="select"
              >
                {ESPECIALIDADES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.especialidad} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="nombre">
                Nombre del servicio
              </label>
              <input
                id="nombre"
                name="nombre"
                defaultValue={servicio?.nombre}
                placeholder="Ej. Planchado de carrocería"
                className="input"
              />
              <FieldError errors={errors.nombre} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="descripcion">
                Descripción
              </label>
              <textarea
                id="descripcion"
                name="descripcion"
                defaultValue={servicio?.descripcion ?? ""}
                placeholder="Detalle del alcance del servicio…"
                className="textarea"
              />
              <FieldError errors={errors.descripcion} />
            </div>
            <div>
              <label className="field-label" htmlFor="precioBase">
                Precio de venta (S/)
              </label>
              <input
                id="precioBase"
                name="precioBase"
                type="number"
                step="0.01"
                min="0"
                defaultValue={servicio?.precioBase}
                placeholder="350.00"
                className="input"
              />
              <FieldError errors={errors.precioBase} />
            </div>
            <div>
              <label className="field-label" htmlFor="tiempoEstimadoHoras">
                Tiempo estimado (horas)
              </label>
              <input
                id="tiempoEstimadoHoras"
                name="tiempoEstimadoHoras"
                type="number"
                step="0.5"
                min="0"
                defaultValue={servicio?.tiempoEstimadoHoras ?? ""}
                placeholder="4"
                className="input"
              />
              <FieldError errors={errors.tiempoEstimadoHoras} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="personalDefaultId">
                Técnico sugerido
              </label>
              <select
                id="personalDefaultId"
                name="personalDefaultId"
                defaultValue={servicio?.personalDefaultId ?? ""}
                className="select"
              >
                <option value="">Sin asignar</option>
                {personal.map((persona) => (
                  <option key={persona.id} value={persona.id}>
                    {persona.nombre}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.personalDefaultId} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>{isEdit ? "Guardar cambios" : "Registrar servicio"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
