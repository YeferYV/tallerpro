"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { FormEvent, ReactNode } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export function FilterForm({ children, className }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const params = new URLSearchParams();
    data.forEach((value, key) => {
      if (typeof value === "string" && value.trim() !== "") params.set(key, value.trim());
    });
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(event.currentTarget);
  }

  return (
    <form
      onSubmit={onSubmit}
      onChange={(event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === "SELECT") {
          event.currentTarget.requestSubmit();
        }
      }}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {children}
      {searchParams.toString() ? (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => router.replace(pathname)}
        >
          Limpiar
        </button>
      ) : null}
    </form>
  );
}

export function SearchField({
  name = "q",
  placeholder = "Buscar…",
  defaultValue,
}: {
  name?: string;
  placeholder?: string;
  defaultValue?: string;
}) {
  const searchParams = useSearchParams();
  return (
    <div className="relative min-w-[220px] flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant" />
      <input
        name={name}
        defaultValue={defaultValue ?? searchParams.get(name) ?? ""}
        placeholder={placeholder}
        className="input h-9 pl-9 text-sm"
      />
    </div>
  );
}
