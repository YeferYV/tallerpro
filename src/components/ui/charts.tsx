import { cn } from "@/lib/cn";
import { money } from "@/lib/format";

export type ChartDatum = { label: string; ingresos: number; egresos: number; highlight?: boolean };

export function IncomeExpenseChart({ data }: { data: ChartDatum[] }) {
  const max = Math.max(1, ...data.flatMap((item) => [item.ingresos, item.egresos]));
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="w-full">
      <div className="flex items-center gap-4 pb-4 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-blue-600" /> Ingresos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-slate-300" /> Egresos
        </span>
      </div>
      <div className="relative h-56 w-full">
        <div className="absolute inset-0 flex flex-col justify-between">
          {ticks.map((tick) => (
            <div key={tick} className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-on-surface-variant/70">
                {money(Math.round(max * tick)).replace(".00", "")}
              </span>
              <div className="h-px flex-1 bg-outline-variant/60" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 flex items-end gap-2 pl-16">
          {data.map((item) => (
            <div key={item.label} className="group flex h-full flex-1 items-end justify-center gap-1">
              <div
                className={cn(
                  "w-1/2 max-w-8 rounded-t-md bg-blue-600 transition-all duration-300 hover:bg-blue-700",
                  item.highlight && "bg-blue-700",
                )}
                style={{ height: `${Math.max(2, (item.ingresos / max) * 100)}%` }}
                title={`${item.label} · Ingresos: ${money(item.ingresos)}`}
              />
              <div
                className="w-1/2 max-w-8 rounded-t-md bg-slate-300 transition-all duration-300 hover:bg-slate-400"
                style={{ height: `${Math.max(2, (item.egresos / max) * 100)}%` }}
                title={`${item.label} · Egresos: ${money(item.egresos)}`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2 pl-16 pt-2">
        {data.map((item) => (
          <span key={item.label} className="flex-1 text-center text-[10px] font-medium capitalize text-on-surface-variant">
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CategoryBars({
  data,
}: {
  data: { label: string; value: number; color?: string }[];
}) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="truncate text-on-surface-variant">{item.label}</span>
            <span className="shrink-0 font-medium tabular-nums text-on-surface">{money(item.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-container-low">
            <div
              className={cn("h-full rounded-full bg-blue-600 transition-all duration-500", item.color)}
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
