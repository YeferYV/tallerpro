"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import type { ActionResult } from "@/lib/action-result";

type FormAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

export function useModalAction(
  action: FormAction,
  options?: { defaultOpen?: boolean; onSuccess?: (state: ActionResult) => void },
) {
  const [open, setOpen] = useState(options?.defaultOpen ?? false);
  const [state, formAction] = useActionState(action, null);
  const pushToast = useUiStore((store) => store.pushToast);
  const router = useRouter();

  useEffect(() => {
    if (!state?.ok) return;
    setOpen(false);
    pushToast({ title: state.message, variant: "success" });
    router.refresh();
    options?.onSuccess?.(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return { open, setOpen, state, formAction };
}
