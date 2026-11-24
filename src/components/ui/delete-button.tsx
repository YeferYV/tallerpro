"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useUiStore } from "@/stores/ui-store";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/cn";

export function DeleteButton({
  action,
  entity,
  title,
  description,
  label = "Eliminar",
  iconOnly = false,
}: {
  action: () => Promise<ActionResult>;
  entity: string;
  title?: string;
  description?: ReactNode;
  label?: string;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setOpen(false);
        pushToast({ title: result.message, variant: "success" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          iconOnly
            ? "btn-icon hover:bg-red-50 hover:text-danger"
            : "btn btn-secondary text-danger hover:border-red-200 hover:bg-red-50",
        )}
        title={label}
        aria-label={`${label} ${entity}`}
      >
        <Trash2 className="size-4" />
        {iconOnly ? null : label}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title ?? `¿Eliminar ${entity}?`}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={pending}
              onClick={handleDelete}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {pending ? "Eliminando…" : "Sí, eliminar"}
            </button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant">
          {description ?? (
            <>
              Esta acción quitará <strong className="text-on-surface">{entity}</strong> del sistema. No se
              puede deshacer.
            </>
          )}
        </p>
        {error ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
