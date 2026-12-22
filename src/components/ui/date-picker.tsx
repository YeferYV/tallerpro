"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { toDateInput } from "@/lib/format";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const monthFormatter = new Intl.DateTimeFormat("es-PE", {
  month: "long",
  year: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const accessibleDateFormatter = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "full",
});

function parseDate(value?: string) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toDateInput(date) === value ? date : null;
}

function monthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function DatePicker({
  id,
  name,
  value,
  defaultValue,
  onChange,
  className,
}: {
  id: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() =>
    monthStart(parseDate(value ?? defaultValue) ?? new Date()),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedValue = value ?? internalValue;
  const selectedDate = parseDate(selectedValue);
  const firstDay = monthStart(visibleMonth);
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const days = Array.from(
    { length: 42 },
    (_, index) => new Date(firstDay.getFullYear(), firstDay.getMonth(), index - leadingDays + 1),
  );

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function changeValue(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onChange?.(nextValue);
    setOpen(false);
  }

  function toggleCalendar() {
    if (!open) setVisibleMonth(monthStart(selectedDate ?? new Date()));
    setOpen((current) => !current);
  }

  return (
    <div ref={containerRef} className="relative">
      {name ? <input type="hidden" name={name} value={selectedValue} /> : null}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={selectedDate ? `Fecha seleccionada: ${accessibleDateFormatter.format(selectedDate)}` : "Seleccionar fecha"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
        onClick={toggleCalendar}
        className={cn(
          "input flex cursor-pointer items-center justify-between gap-2 text-left",
          className,
        )}
      >
        <span className={selectedDate ? "" : "text-on-surface-variant/70"}>
          {selectedDate ? dateFormatter.format(selectedDate) : "Seleccionar fecha"}
        </span>
        <CalendarDays className="size-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Calendario"
          className="absolute left-0 top-full z-50 mt-2 w-[292px] rounded-xl border border-outline-variant bg-surface-container-lowest p-3 shadow-card"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              className="btn-icon"
              aria-label="Mes anterior"
              onClick={() =>
                setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))
              }
            >
              <ChevronLeft className="size-4" />
            </button>
            <div className="text-sm font-semibold capitalize text-on-surface" aria-live="polite">
              {monthFormatter.format(visibleMonth)}
            </div>
            <button
              type="button"
              className="btn-icon"
              aria-label="Mes siguiente"
              onClick={() =>
                setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))
              }
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="mb-1 grid grid-cols-7">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1 text-center text-xs font-medium text-on-surface-variant">
                {day}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const dateValue = toDateInput(day);
              const isSelected = dateValue === selectedValue;
              const isCurrentMonth = day.getMonth() === visibleMonth.getMonth();
              const isToday = dateValue === toDateInput(new Date());
              return (
                <button
                  key={dateValue}
                  type="button"
                  aria-label={accessibleDateFormatter.format(day)}
                  aria-pressed={isSelected}
                  onClick={() => changeValue(dateValue)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-sm transition-colors hover:bg-surface-container-low",
                    isSelected && "bg-primary font-semibold text-white hover:bg-primary",
                    !isSelected && isToday && "font-semibold text-primary",
                    !isCurrentMonth && !isSelected && "text-on-surface-variant/50",
                  )}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-between border-t border-outline-variant pt-2">
            <button
              type="button"
              className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-surface-container-low"
              onClick={() => changeValue("")}
            >
              Limpiar
            </button>
            <button
              type="button"
              className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-surface-container-low"
              onClick={() => changeValue(toDateInput(new Date()))}
            >
              Hoy
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
