"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormFeedback } from "@/components/ui/form-feedback";

const DEMO_ACCOUNTS = [
  { label: "Administrador", email: "admin@tallerpro.pe", password: "Taller2026!" },
  { label: "Jefe de taller", email: "jefe@tallerpro.pe", password: "Taller2026!" },
  { label: "Asesor", email: "asesor@tallerpro.pe", password: "Taller2026!" },
];

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("admin@tallerpro.pe");
  const [password, setPassword] = useState("Taller2026!");

  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <FormFeedback state={state} />

      <div>
        <label htmlFor="email" className="field-label">
          Correo electrónico
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="tu.correo@tallerpro.pe"
            className="input h-11 pl-9"
            aria-invalid={Boolean(fieldErrors.email)}
          />
        </div>
        <FieldError errors={fieldErrors.email} />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="text-xs font-medium text-on-surface-variant">
            Contraseña
          </label>
          <button type="button" className="text-[11px] font-medium text-primary hover:underline" title="Contacta al administrador">
            ¿Olvidaste tu contraseña?
          </button>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mínimo 8 caracteres"
            className="input h-11 pl-9 pr-10"
            aria-invalid={Boolean(fieldErrors.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-on-surface"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <FieldError errors={fieldErrors.password} />
      </div>

      <label className="flex items-center gap-2 text-xs text-on-surface-variant">
        <input
          type="checkbox"
          name="remember"
          defaultChecked
          className="size-4 rounded border-outline-variant text-primary focus:ring-primary/30"
        />
        Recordarme en este equipo
      </label>

      <SubmitButton
        className="btn btn-primary h-11 w-full"
        pendingText="Verificando credenciales…"
        icon={<ShieldCheck className="size-4" />}
      >
        Ingresar al sistema
      </SubmitButton>

      <div className="pt-2">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Credenciales de demostración
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
              }}
              className="rounded-lg border border-outline-variant bg-surface px-2 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-primary"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-on-surface-variant">
          Contraseña demo: <span className="font-mono font-medium text-on-surface">Taller2026!</span>
        </p>
      </div>
    </form>
  );
}
