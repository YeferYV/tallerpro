"use client";

import { AlertCircle } from "lucide-react";
import type { ActionResult } from "@/lib/action-result";

export function FormFeedback({ state }: { state: ActionResult | null }) {
  if (!state || state.ok || !state.message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{state.message}</span>
    </div>
  );
}

export function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="field-error">{errors[0]}</p>;
}
