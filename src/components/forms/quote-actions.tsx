"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRightLeft, Check, Loader2, RotateCcw, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useUiStore } from "@/stores/ui-store";
import { convertirCotizacion, updateCotizacionEstado } from "@/lib/actions/cotizaciones";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/cn";

export function CotizacionActions({
  cotizacionId,
  estado,
  ordenId,
}: {
  cotizacionId: string;
  estado: string;
  ordenId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);

  function run(action: () => Promise<ActionResult>, redirectToOrder = false) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        pushToast({ title: result.message, variant: "error" });
        return;
      }
      pushToast({ title: result.message, variant: "success" });
      setOpen(false);
      if (redirectToOrder && typeof result.data?.id === "string") {
        router.push(`/ordenes/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  }

  if (estado === "CONVERTIDA_A_OT") {
    return ordenId ? (
      <Link href={`/ordenes/${ordenId}`} className="btn btn-secondary btn-sm">
        Ver OT <ArrowRightLeft className="size-3.5" />
      </Link>
    ) : (
      <span className="text-[11px] font-medium text-on-surface-variant">Convertida</span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {estado === "BORRADOR" ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50"
          disabled={pending}
          onClick={() => run(() => updateCotizacionEstado(cotizacionId, "AUTORIZADA"))}
        >
          <Check className="size-3.5" /> Autorizar
        </button>
      ) : null}

      {estado === "AUTORIZADA" ? (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={pending}
          onClick={() => setOpen(true)}
        >
          <ArrowRightLeft className="size-3.5" /> Convertir a OT
        </button>
      ) : null}

      {estado === "RECHAZADA" ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={pending}
          onClick={() => run(() => updateCotizacionEstado(cotizacionId, "BORRADOR"))}
        >
          <RotateCcw className="size-3.5" /> Reabrir
        </button>
      ) : null}

      {estado !== "RECHAZADA" ? (
        <button
          type="button"
          className="btn btn-ghost btn-sm text-danger hover:bg-red-50"
          disabled={pending}
          title="Rechazar cotización"
          onClick={() => run(() => updateCotizacionEstado(cotizacionId, "RECHAZADA"))}
        >
          <X className="size-3.5" /> Rechazar
        </button>
      ) : null}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Convertir cotización en orden de trabajo"
        description="Se generará una OT con los servicios y materiales de la cotización. El stock se descontará del almacén."
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className={cn("btn btn-primary")}
              disabled={pending}
              onClick={() => run(() => convertirCotizacion(cotizacionId), true)}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRightLeft className="size-4" />}
              {pending ? "Generando OT…" : "Sí, convertir a OT"}
            </button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant">
          La cotización pasará a estado <strong className="text-on-surface">convertida</strong> y ya no
          podrá editarse ni eliminarse. Esta acción no se puede deshacer.
        </p>
      </Modal>
    </div>
  );
}
