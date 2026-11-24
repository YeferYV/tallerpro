import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function KpiCard({
  label,
  value,
  helper,
  icon,
  accent = "blue",
}: {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  icon: ReactNode;
  accent?: "blue" | "green" | "amber" | "red" | "slate";
}) {
  const accents = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="card flex flex-col justify-between p-5 transition-shadow hover:shadow-lifted">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-on-surface-variant">{label}</p>
          <p className="mt-1.5 truncate text-[28px] font-bold leading-9 tracking-tight text-on-surface">
            {value}
          </p>
        </div>
        <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", accents[accent])}>
          {icon}
        </div>
      </div>
      {helper ? (
        <div className="mt-4 border-t border-outline-variant/60 pt-3 text-xs text-on-surface-variant">
          {helper}
        </div>
      ) : null}
    </div>
  );
}
