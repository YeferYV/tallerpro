"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock3, X } from "lucide-react";
import { marcarAsistenciaDia } from "@/lib/actions/personal";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { estado: "PRESENTE", label: "Presente", icon: Check, active: "bg-emerald-600 text-white", idle: "text-emerald-700 hover:bg-emerald-50" },
  { estado: "AUSENTE", label: "Ausente", icon: X, active: "bg-red-600 text-white", idle: "text-red-700 hover:bg-red-50" },
  { estado: "PERMISO", label: "Permiso", icon: Clock3, active: "bg-amber-500 text-white", idle: "text-amber-700 hover:bg-amber-50" },
];

export function AsistenciaButtons({
  personalId,
  estado,
}: {
  personalId: string;
  estado: string;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);

  return (
    <div className="flex items-center gap-1">
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = estado === option.estado;
        return (
          <button
            key={option.estado}
            type="button"
            disabled={pending}
            title={option.label}
            aria-label={`Marcar ${option.label}`}
            onClick={() => {
              startTransition(async () => {
                const result = await marcarAsistenciaDia(personalId, option.estado);
                pushToast({
                  title: result.message,
                  variant: result.ok ? "success" : "error",
                });
                router.refresh();
              });
            }}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-md border border-transparent transition-colors disabled:opacity-50",
              active ? option.active : cn("bg-surface", option.idle),
            )}
          >
            <Icon className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}
