"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function SubmitButton({
  children,
  pendingText = "Guardando…",
  className = "btn btn-primary",
  icon,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  icon?: ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn(className)}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : icon}
      {pending ? pendingText : children}
    </button>
  );
}
