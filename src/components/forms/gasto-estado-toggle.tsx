"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toggleEstadoGasto } from "@/lib/actions/gastos";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/cn";

export function GastoEstadoToggle({
  gastoId,
  estado,
}: {
  gastoId: string;
  estado: string;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);
  const pagado = estado === "PAGADO";

  function toggle() {
    startTransition(async () => {
      const result = await toggleEstadoGasto(gastoId);
      pushToast({ title: result.message, variant: result.ok ? "success" : "error" });
      if (result.ok) router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      title={pagado ? "Marcar como pendiente" : "Marcar como pagado"}
      className={cn(
        "badge border transition-colors disabled:opacity-60",
        pagado
          ? "border-emerald-200 bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
          : "border-amber-200 bg-amber-100 text-amber-700 hover:bg-amber-200",
      )}
    >
      {pending ? <Loader2 className="size-3 animate-spin" /> : <span className="size-1.5 rounded-full bg-current" />}
      {pagado ? "Pagado" : "Pendiente"}
    </button>
  );
}
