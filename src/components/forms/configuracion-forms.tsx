"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Pencil, Plus, Save, ShieldCheck, UserPlus, UserX } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";
import { useModalAction } from "@/components/forms/use-modal-action";
import {
  createCuenta,
  createUsuario,
  toggleUsuarioActivo,
  updateEmpresa,
  updateUsuario,
} from "@/lib/actions/configuracion";
import { useUiStore } from "@/stores/ui-store";
import { ROL_LABEL } from "@/lib/format";

export type EmpresaData = {
  razonSocial: string;
  ruc: string;
  telefono: string;
  email: string | null;
  direccion: string;
  logoUrl: string | null;
  igvPorcentaje: number;
  moneda: string;
} | null;

export function EmpresaForm({ empresa }: { empresa: EmpresaData }) {
  const [state, formAction] = useActionState(updateEmpresa, null);
  const [logoFileName, setLogoFileName] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pushToast = useUiStore((store) => store.pushToast);
  const errors = state?.fieldErrors ?? {};

  useEffect(() => {
    if (!state?.ok) return;
    setLogoFileName("");
    if (logoInputRef.current) logoInputRef.current.value = "";
    pushToast({ title: state.message, variant: "success" });
    router.refresh();
  }, [state, pushToast, router]);

  return (
    <form action={formAction} className="space-y-6">
      <FormFeedback state={state} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <div>
            <label className="field-label" htmlFor="empresa-razon">
              Nombre comercial / Razón social *
            </label>
            <input
              id="empresa-razon"
              name="razonSocial"
              defaultValue={empresa?.razonSocial ?? "TallerPro Precision Ops S.A.C."}
              className="input"
              required
            />
            <FieldError errors={errors.razonSocial} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="empresa-ruc">
                RUC (11 dígitos) *
              </label>
              <input
                id="empresa-ruc"
                name="ruc"
                inputMode="numeric"
                maxLength={11}
                defaultValue={empresa?.ruc ?? "20601234567"}
                className="input"
                required
              />
              <FieldError errors={errors.ruc} />
            </div>
            <div>
              <label className="field-label" htmlFor="empresa-telefono">
                Teléfono / WhatsApp *
              </label>
              <input
                id="empresa-telefono"
                name="telefono"
                defaultValue={empresa?.telefono ?? ""}
                className="input"
                required
              />
              <FieldError errors={errors.telefono} />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="empresa-direccion">
              Dirección comercial *
            </label>
            <input
              id="empresa-direccion"
              name="direccion"
              defaultValue={empresa?.direccion ?? ""}
              className="input"
              required
            />
            <FieldError errors={errors.direccion} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="empresa-email">
                Correo de contacto
              </label>
              <input
                id="empresa-email"
                name="email"
                type="email"
                defaultValue={empresa?.email ?? ""}
                className="input"
                placeholder="contacto@tallerpro.pe"
              />
              <FieldError errors={errors.email} />
            </div>
            <div>
              <label className="field-label" htmlFor="empresa-igv">
                IGV aplicado (%)
              </label>
              <input
                id="empresa-igv"
                name="igvPorcentaje"
                type="number"
                min={0}
                max={50}
                step="0.01"
                defaultValue={empresa?.igvPorcentaje ?? 18}
                className="input"
              />
              <FieldError errors={errors.igvPorcentaje} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-outline bg-surface/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
            <Building2 className="size-4 text-primary" /> Logotipo del taller
          </div>
          <p className="mt-1 text-xs text-on-surface-variant">
            Se incluirá en presupuestos, comprobantes y órdenes impresas.
          </p>
          <div className="mt-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-outline-variant bg-white">
            {empresa?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={empresa.logoUrl} alt="Logotipo del taller" className="max-h-full max-w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-on-surface-variant">
                <Building2 className="size-10 opacity-40" />
                <span className="text-xs">Sin logotipo</span>
              </div>
            )}
          </div>
          <div className="mt-4">
            <label className="field-label" htmlFor="empresa-logo">
              Subir logotipo
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={logoInputRef}
                id="empresa-logo"
                name="logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="peer sr-only"
                aria-describedby="empresa-logo-status"
                onChange={(event) => setLogoFileName(event.target.files?.[0]?.name ?? "")}
              />
              <label
                htmlFor="empresa-logo"
                className="btn btn-secondary btn-sm cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30"
              >
                Elegir archivo
              </label>
              <span
                id="empresa-logo-status"
                className="text-xs text-on-surface-variant"
                aria-live="polite"
              >
                {logoFileName
                  ? `Archivo seleccionado: ${logoFileName}`
                  : empresa?.logoUrl
                    ? "Logotipo guardado. No es necesario seleccionarlo nuevamente."
                    : "Ningún archivo seleccionado."}
              </span>
            </div>
            <FieldError errors={errors.logo} />
          </div>
          <p className="mt-2 text-[10px] text-on-surface-variant">
            Formatos permitidos: PNG, JPG o WebP. Tamaño máximo: 3 MB.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
        <p className="text-xs text-on-surface-variant">
          Los cambios aplican a todos los módulos y documentos generados.
        </p>
        <SubmitButton icon={<Save className="size-4" />}>Guardar cambios</SubmitButton>
      </div>
    </form>
  );
}

export function CuentaFormModal() {
  const { open, setOpen, state, formAction } = useModalAction(createCuenta);
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        <Plus className="size-3.5" /> Agregar cuenta bancaria
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nueva cuenta bancaria"
        description="Cuenta para cobros de facturas y transferencias de clientes."
        size="md"
      >
        <form action={formAction} className="space-y-4">
          <FormFeedback state={state} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="cuenta-banco">
                Banco
              </label>
              <input id="cuenta-banco" name="banco" className="input" placeholder="BCP, BBVA, Interbank…" />
              <FieldError errors={errors.banco} />
            </div>
            <div>
              <label className="field-label" htmlFor="cuenta-moneda">
                Moneda
              </label>
              <select id="cuenta-moneda" name="moneda" defaultValue="PEN" className="select">
                <option value="PEN">Soles (S/)</option>
                <option value="USD">Dólares (US$)</option>
              </select>
              <FieldError errors={errors.moneda} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="cuenta-titular">
                Titular
              </label>
              <input
                id="cuenta-titular"
                name="titular"
                className="input"
                defaultValue="TallerPro Precision Ops S.A.C."
              />
              <FieldError errors={errors.titular} />
            </div>
            <div>
              <label className="field-label" htmlFor="cuenta-numero">
                Número de cuenta
              </label>
              <input id="cuenta-numero" name="numeroCuenta" className="input" placeholder="193-…" />
              <FieldError errors={errors.numeroCuenta} />
            </div>
            <div>
              <label className="field-label" htmlFor="cuenta-cci">
                CCI
              </label>
              <input id="cuenta-cci" name="cci" className="input" placeholder="002-…" />
              <FieldError errors={errors.cci} />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton>Agregar cuenta</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export type UsuarioData = {
  id: string;
  nombreCompleto: string;
  email: string;
  rol: string;
  telefono: string | null;
  activo: boolean;
};

export function UsuarioFormModal({
  usuario,
  trigger = "icon",
}: {
  usuario?: UsuarioData;
  trigger?: "icon" | "primary";
}) {
  const isEdit = Boolean(usuario);
  const { open, setOpen, state, formAction } = useModalAction(
    isEdit ? updateUsuario : createUsuario,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <>
      {trigger === "primary" ? (
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <UserPlus className="size-4" /> Nuevo usuario
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-icon hover:bg-blue-50 hover:text-primary"
          title="Editar usuario"
          aria-label={`Editar a ${usuario?.nombreCompleto}`}
        >
          <Pencil className="size-4" />
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Editar usuario" : "Nuevo usuario del sistema"}
        description="Define el rol y las credenciales de acceso al sistema."
        size="md"
      >
        <form action={formAction} className="space-y-4">
          {usuario ? <input type="hidden" name="id" value={usuario.id} /> : null}
          <FormFeedback state={state} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="usuario-nombre">
                Nombre completo
              </label>
              <input
                id="usuario-nombre"
                name="nombreCompleto"
                defaultValue={usuario?.nombreCompleto}
                className="input"
                required
              />
              <FieldError errors={errors.nombreCompleto} />
            </div>
            <div>
              <label className="field-label" htmlFor="usuario-email">
                Correo electrónico
              </label>
              <input
                id="usuario-email"
                name="email"
                type="email"
                defaultValue={usuario?.email}
                className="input"
                required
              />
              <FieldError errors={errors.email} />
            </div>
            <div>
              <label className="field-label" htmlFor="usuario-telefono">
                Teléfono
              </label>
              <input
                id="usuario-telefono"
                name="telefono"
                defaultValue={usuario?.telefono ?? ""}
                className="input"
              />
              <FieldError errors={errors.telefono} />
            </div>
            <div>
              <label className="field-label" htmlFor="usuario-rol">
                Rol
              </label>
              <select id="usuario-rol" name="rol" defaultValue={usuario?.rol ?? "ASESOR"} className="select">
                {Object.entries(ROL_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <FieldError errors={errors.rol} />
            </div>
            <div>
              <label className="field-label" htmlFor="usuario-password">
                {isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}
              </label>
              <input
                id="usuario-password"
                name="password"
                type="password"
                minLength={8}
                className="input"
                placeholder={isEdit ? "Dejar en blanco para conservar" : "Mínimo 8 caracteres"}
                required={!isEdit}
              />
              <FieldError errors={errors.password} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-on-surface">
            <input
              type="checkbox"
              name="activo"
              defaultChecked={usuario?.activo ?? true}
              className="size-4 rounded border-outline-variant accent-blue-600"
            />
            Usuario activo (puede iniciar sesión)
          </label>
          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <SubmitButton icon={<ShieldCheck className="size-4" />}>
              {isEdit ? "Guardar usuario" : "Crear usuario"}
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function UsuarioToggleButton({
  usuarioId,
  activo,
  isSelf,
}: {
  usuarioId: string;
  activo: boolean;
  isSelf: boolean;
}) {
  const { open, setOpen } = useModalActionNoop();
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const pushToast = useUiStore((store) => store.pushToast);

  async function confirm() {
    setPending(true);
    const result = await toggleUsuarioActivo(usuarioId);
    setPending(false);
    setOpen(false);
    pushToast({ title: result.message, variant: result.ok ? "success" : "error" });
    if (result.ok) router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isSelf}
        title={isSelf ? "No puedes desactivar tu propio usuario" : activo ? "Desactivar" : "Activar"}
        className="btn-icon hover:bg-surface-container-low disabled:opacity-40"
      >
        <UserX className="size-4" />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={activo ? "Desactivar usuario" : "Activar usuario"}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={confirm} disabled={pending}>
              {pending ? "Procesando…" : activo ? "Sí, desactivar" : "Sí, activar"}
            </button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant">
          {activo
            ? "El usuario dejará de poder iniciar sesión, pero su historial se conserva."
            : "El usuario podrá volver a iniciar sesión en el sistema."}
        </p>
      </Modal>
    </>
  );
}

function useModalActionNoop() {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}
