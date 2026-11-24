"use client";

import { create } from "zustand";

export type QuoteServiceLine = {
  key: string;
  servicioId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
};

export type QuoteItemLine = {
  key: string;
  itemId: string;
  nombre: string;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
};

type QuoteDraftState = {
  servicios: QuoteServiceLine[];
  items: QuoteItemLine[];
  addServicio: (line: Omit<QuoteServiceLine, "key">) => void;
  addItem: (line: Omit<QuoteItemLine, "key">) => void;
  removeServicio: (key: string) => void;
  removeItem: (key: string) => void;
  updateServicio: (key: string, patch: Partial<QuoteServiceLine>) => void;
  updateItem: (key: string, patch: Partial<QuoteItemLine>) => void;
  clear: () => void;
};

const key = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const useQuoteDraftStore = create<QuoteDraftState>((set) => ({
  servicios: [],
  items: [],
  addServicio: (line) =>
    set((state) => ({ servicios: [...state.servicios, { ...line, key: key() }] })),
  addItem: (line) => set((state) => ({ items: [...state.items, { ...line, key: key() }] })),
  removeServicio: (lineKey) =>
    set((state) => ({ servicios: state.servicios.filter((line) => line.key !== lineKey) })),
  removeItem: (lineKey) =>
    set((state) => ({ items: state.items.filter((line) => line.key !== lineKey) })),
  updateServicio: (lineKey, patch) =>
    set((state) => ({
      servicios: state.servicios.map((line) => (line.key === lineKey ? { ...line, ...patch } : line)),
    })),
  updateItem: (lineKey, patch) =>
    set((state) => ({
      items: state.items.map((line) => (line.key === lineKey ? { ...line, ...patch } : line)),
    })),
  clear: () => set({ servicios: [], items: [] }),
}));
