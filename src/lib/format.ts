import { z } from "zod";

export const IGV_RATE = 0.18;
export const CURRENCY = "PEN";

export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calcTotals(lines: { cantidad: number; precioUnitario: number }[]) {
  const subtotal = round2(lines.reduce((acc, line) => acc + line.cantidad * line.precioUnitario, 0));
  const igv = round2(subtotal * IGV_RATE);
  return { subtotal, igv, total: round2(subtotal + igv) };
}

export const moneyFormatter = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  currencyDisplay: "symbol",
  minimumFractionDigits: 2,
});

export function money(value: number | string | { toString(): string } | null | undefined) {
  if (value === null || value === undefined) return "S/ 0.00";
  const n = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(n) ? moneyFormatter.format(n).replace("PEN", "S/").replace(/\s+/g, " ") : "S/ 0.00";
}

export function num(value: number | string | { toString(): string } | null | undefined) {
  if (value === null || value === undefined) return 0;
  const n = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(n) ? n : 0;
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatDateLong(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function toDateInput(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function padNumber(value: number, size = 4) {
  return String(value).padStart(size, "0");
}

export function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export const ESTADO_ORDEN = {
  EN_PROCESO: { label: "En proceso", tone: "info" as const },
  EN_ESPERA: { label: "Pendiente", tone: "warning" as const },
  FINALIZADA: { label: "Finalizada", tone: "success" as const },
  ENTREGADA: { label: "Entregada", tone: "neutral" as const },
  ANULADA: { label: "Anulada", tone: "danger" as const },
} satisfies Record<string, { label: string; tone: "info" | "warning" | "success" | "neutral" | "danger" }>;

export const ESTADO_COTIZACION = {
  BORRADOR: { label: "Borrador", tone: "neutral" as const },
  AUTORIZADA: { label: "Aprobada para orden", tone: "success" as const },
  RECHAZADA: { label: "Rechazada", tone: "danger" as const },
  CONVERTIDA_A_OT: { label: "Ya convertida", tone: "info" as const },
} satisfies Record<string, { label: string; tone: "info" | "warning" | "success" | "neutral" | "danger" }>;

export const ESTADO_GASTO = {
  PAGADO: { label: "Pagado", tone: "success" as const },
  PENDIENTE: { label: "Pendiente", tone: "warning" as const },
} satisfies Record<string, { label: string; tone: "info" | "warning" | "success" | "neutral" | "danger" }>;

export const ESTADO_BAHIA = {
  DISPONIBLE: { label: "Disponible", tone: "success" as const },
  OCUPADA: { label: "Ocupada", tone: "info" as const },
  EN_MANTENIMIENTO: { label: "Mantenimiento", tone: "warning" as const },
} satisfies Record<string, { label: string; tone: "info" | "warning" | "success" | "neutral" | "danger" }>;

export const ESTADO_ASISTENCIA = {
  SIN_REGISTRAR: { label: "Sin registrar", tone: "neutral" as const },
  PRESENTE: { label: "Presente", tone: "success" as const },
  AUSENTE: { label: "Ausente", tone: "danger" as const },
  PERMISO: { label: "Permiso", tone: "warning" as const },
} satisfies Record<string, { label: string; tone: "info" | "warning" | "success" | "neutral" | "danger" }>;

export const ROL_LABEL: Record<string, string> = {
  ADMINISTRADOR: "Administrador",
  JEFE_TALLER: "Jefe de taller",
  ASESOR: "Asesor de servicio",
  ALMACENERO: "Almacenero",
  TECNICO: "Técnico",
};

export const CATEGORIA_GASTO_LABEL: Record<string, string> = {
  PAGO_PERSONAL_DESTAJO: "Pago de destajo",
  PLANILLA: "Planilla",
  COMPRA_REPUESTOS: "Compra de repuestos",
  SERVICIOS_BASICOS: "Servicios básicos",
  ALQUILER: "Alquiler",
  HERRAMIENTAS: "Herramientas",
  TRANSPORTE: "Transporte",
  MANTENIMIENTO: "Mantenimiento",
  OTROS: "Otros",
};

export const MEDIO_PAGO_LABEL: Record<string, string> = {
  TRANSFERENCIA_BANCARIA: "Transferencia bancaria",
  EFECTIVO: "Efectivo",
  YAPE_PLIN: "Yape / Plin",
  TARJETA_DEBITO_CREDITO: "Tarjeta débito/crédito",
};

export const TIPO_MOVIMIENTO_LABEL: Record<string, string> = {
  ENTRADA: "Entrada",
  SALIDA_CONSUMO: "Salida por consumo",
  DEVOLUCION: "Devolución",
  AJUSTE: "Ajuste",
};

export const UNIDADES = ["UNIDAD", "LITRO", "GALON", "KIT", "KILOGRAMO", "METRO", "JUEGO"] as const;

export function periodRange(periodo: string | undefined, desde?: string, hasta?: string) {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  switch (periodo) {
    case "hoy":
      start.setHours(0, 0, 0, 0);
      return { start, end, label: "Hoy" };
    case "semana": {
      const day = start.getDay() || 7;
      start.setDate(start.getDate() - day + 1);
      start.setHours(0, 0, 0, 0);
      return { start, end, label: "Esta semana" };
    }
    case "anio":
      return { start: new Date(now.getFullYear(), 0, 1), end, label: `Año ${now.getFullYear()}` };
    case "personalizado": {
      const customStart = desde ? new Date(`${desde}T00:00:00`) : new Date(now.getFullYear(), now.getMonth(), 1);
      const customEnd = hasta ? new Date(`${hasta}T23:59:59`) : end;
      return { start: customStart, end: customEnd, label: "Personalizado" };
    }
    case "mes":
    default:
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1),
        end,
        label: "Este mes",
      };
  }
}

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

export function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("es-PE", { month: "short" }).format(date).replace(".", "");
}
