"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { updateOrdenEstado } from "@/lib/actions/ordenes";
import { useUiStore } from "@/stores/ui-store";
import { ESTADO_ORDEN } from "@/lib/format";
import { cn } from "@/lib/cn";

const ESTADOS = ["EN_ESPERA", "EN_PROCESO", "FINALIZADA", "ENTREGADA", "ANULADA"] as const;

const toneClass: Record<string, string> = {
  EN_ESPERA: "bg-amber-500 text-white",
  EN_PROCESO: "bg-blue-600 text-white",
  FINALIZADA: "bg-emerald-600 text-white",
  ENTREGADA: "bg-slate-200 text-slate-700",
  ANULADA: "bg-red-100 text-red-700",
};

export function OrdenEstadoSelect({
  ordenId,
  estado,
  className,
}: {
  ordenId: string;
  estado: string;
  className?: string;
}) {
  const [value, setValue] = useState(estado);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);

  function change(next: string) {
    const previous = value;
    setValue(next);
    startTransition(async () => {
      const result = await updateOrdenEstado(ordenId, next);
      if (result.ok) {
        pushToast({ title: result.message, variant: "success" });
        router.refresh();
      } else {
        setValue(previous);
        pushToast({ title: result.message, variant: "error" });
      }
    });
  }

  return (
    <span className={cn("relative inline-flex items-center", className)}>
      <select
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        aria-label="Cambiar estado de la orden"
        className={cn(
          "h-7 cursor-pointer appearance-none rounded-full border-0 py-0 pl-3 pr-7 text-[11px] font-semibold tracking-wide outline-none transition focus:ring-2 focus:ring-primary/30 disabled:opacity-70",
          toneClass[value] ?? "bg-slate-100 text-slate-600",
        )}
      >
        {ESTADOS.map((state) => (
          <option key={state} value={state}>
            {ESTADO_ORDEN[state].label}
          </option>
        ))}
      </select>
      {pending ? (
        <Loader2 className="pointer-events-none absolute right-2 size-3 animate-spin" />
      ) : (
        <ChevronDown className="pointer-events-none absolute right-2 size-3" />
      )}
    </span>
  );
}
