"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { createItem, updateItem } from "@/lib/actions/almacen";
import { useModalAction } from "@/components/forms/use-modal-action";
import { money, UNIDADES } from "@/lib/format";

export type ItemEditable = {
  id: string;
  codigoSku: string;
  descripcion: string;
  marca: string;
  tipo: string;
  clasificacion: string;
  abastecimiento: string;
  proveedorId: string;
  unidadMedida: string;
  stockActual: number;
  stockMinimo: number;
  precioCosto: number;
  margenGananciaPorc: number;
};

export function ItemFormModal({
  item,
  proveedores,
}: {
  item?: ItemEditable;
  proveedores: { id: string; razonSocial: string }[];
}) {
  const isEdit = Boolean(item);
  const { open, setOpen, state, formAction } = useModalAction(isEdit ? updateItem : createItem);
  const errors = state?.fieldErrors ?? {};
  const [costo, setCosto] = useState(item?.precioCosto ?? 0);
  const [margen, setMargen] = useState(item?.margenGananciaPorc ?? 30);
  const sugerido = Math.round(costo * (1 + margen / 100) * 100) / 100;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={isEdit ? "btn-icon" : "btn btn-primary"}
        title={isEdit ? "Editar material" : undefined}
        aria-label={isEdit ? "Editar material" : undefined}
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? null : "Registrar material"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? `Editar material ${item?.codigoSku}` : "Registrar material o repuesto"}
        description="El precio de venta se calcula con el costo y el margen configurado."
        size="lg"
      >
        <form action={formAction} className="space-y-5">
          {item ? <input type="hidden" name="id" value={item.id} /> : null}
          <FormFeedback state={state} />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <label className="field-label" htmlFor="codigoSku">
                Código / SKU
              </label>
              <input
                id="codigoSku"
                name="codigoSku"
                defaultValue={item?.codigoSku}
                placeholder="REP-001"
                className="input font-mono uppercase"
              />
              <FieldError errors={errors.codigoSku} />
            </div>
            <div>
              <label className="field-label" htmlFor="marca">
                Marca
              </label>
              <input
                id="marca"
                name="marca"
                defaultValue={item?.marca}
                placeholder="3M, Bosch, Motul…"
                className="input"
              />
              <FieldError errors={errors.marca} />
            </div>
            <div>
              <label className="field-label" htmlFor="unidadMedida">
                Unidad de medida
              </label>
              <select
                id="unidadMedida"
                name="unidadMedida"
                defaultValue={item?.unidadMedida ?? "UNIDAD"}
                className="select"
              >
                {UNIDADES.map((unidad) => (
                  <option key={unidad} value={unidad}>
                    {unidad}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.unidadMedida} />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="field-label" htmlFor="descripcion">
                Descripción del material
              </label>
              <input
                id="descripcion"
                name="descripcion"
                defaultValue={item?.descripcion}
                placeholder="Ej. Filtro de aceite sintético Hilux"
                className="input"
              />
              <FieldError errors={errors.descripcion} />
            </div>
            <div>
              <label className="field-label" htmlFor="tipo">
                Tipo
              </label>
              <select id="tipo" name="tipo" defaultValue={item?.tipo ?? "REPUESTO"} className="select">
                <option value="MATERIAL">Material</option>
                <option value="REPUESTO">Repuesto</option>
                <option value="HERRAMIENTA">Herramienta</option>
              </select>
              <FieldError errors={errors.tipo} />
            </div>
            <div>
              <label className="field-label" htmlFor="clasificacion">
                Clasificación
              </label>
              <select
                id="clasificacion"
                name="clasificacion"
                defaultValue={item?.clasificacion ?? "ORIGINAL"}
                className="select"
              >
                <option value="ORIGINAL">Original</option>
                <option value="ALTERNATIVO">Alternativo</option>
                <option value="SEGUNDO_USO">Segundo uso</option>
              </select>
              <FieldError errors={errors.clasificacion} />
            </div>
            <div>
              <label className="field-label" htmlFor="abastecimiento">
                Abastecimiento
              </label>
              <select
                id="abastecimiento"
                name="abastecimiento"
                defaultValue={item?.abastecimiento ?? "EN_STOCK"}
                className="select"
              >
                <option value="EN_STOCK">En stock</option>
                <option value="A_PEDIDO">A pedido</option>
                <option value="AMBOS">Ambos</option>
              </select>
              <FieldError errors={errors.abastecimiento} />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="field-label" htmlFor="proveedorId">
                Proveedor
              </label>
              <select
                id="proveedorId"
                name="proveedorId"
                defaultValue={item?.proveedorId ?? ""}
                className="select"
              >
                <option value="">Selecciona un proveedor</option>
                {proveedores.map((proveedor) => (
                  <option key={proveedor.id} value={proveedor.id}>
                    {proveedor.razonSocial}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.proveedorId} />
            </div>
            <div>
              <label className="field-label" htmlFor="stockActual">
                Stock actual
              </label>
              <input
                id="stockActual"
                name="stockActual"
                type="number"
                min={0}
                defaultValue={item?.stockActual ?? 0}
                disabled={isEdit}
                className="input disabled:bg-surface-container-low"
              />
              {isEdit ? (
                <p className="mt-1 text-[10px] text-on-surface-variant">
                  Usa «Movimiento» para ajustar el stock físico.
                </p>
              ) : null}
              <FieldError errors={errors.stockActual} />
            </div>
            <div>
              <label className="field-label" htmlFor="stockMinimo">
                Stock mínimo
              </label>
              <input
                id="stockMinimo"
                name="stockMinimo"
                type="number"
                min={0}
                defaultValue={item?.stockMinimo ?? 0}
                className="input"
              />
              <FieldError errors={errors.stockMinimo} />
            </div>
            <div>
              <label className="field-label" htmlFor="precioCosto">
                Precio de compra (S/)
              </label>
              <input
                id="precioCosto"
                name="precioCosto"
                type="number"
                step="0.01"
                min="0"
                value={costo}
                onChange={(event) => setCosto(Number(event.target.value))}
                className="input"
              />
              <FieldError errors={errors.precioCosto} />
            </div>
            <div>
              <label className="field-label" htmlFor="margenGananciaPorc">
                Margen (%)
              </label>
              <input
                id="margenGananciaPorc"
                name="margenGananciaPorc"
                type="number"
                step="0.01"
                min="0"
                max="500"
                value={margen}
                onChange={(event) => setMargen(Number(event.target.value))}
                className="input"
              />
              <FieldError errors={errors.margenGananciaPorc} />
            </div>
            <div className="col-span-2 sm:col-span-3 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2.5">
              <span className="text-xs font-medium text-blue-800">Precio de venta sugerido</span>
              <span className="text-sm font-bold tabular-nums text-blue-900">{money(sugerido)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>{isEdit ? "Guardar cambios" : "Registrar material"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
