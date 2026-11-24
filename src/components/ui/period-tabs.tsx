"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

export function PeriodTabs({
  options,
  param = "periodo",
}: {
  options: { label: string; value: string }[];
  param?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get(param) ?? options[0]?.value;

  return (
    <div className="inline-flex flex-wrap items-center rounded-xl bg-surface-container-low p-1 shadow-sm" role="tablist">
      {options.map((option) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set(param, option.value);
        return (
          <Link
            key={option.value}
            href={`${pathname}?${params.toString()}`}
            role="tab"
            aria-selected={current === option.value}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              current === option.value
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}
