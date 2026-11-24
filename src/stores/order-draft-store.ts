"use client";

import { create } from "zustand";

export type DraftServiceLine = {
  key: string;
  servicioId: string;
  nombre: string;
  personalId: string;
  cantidad: number;
  precioUnitario: number;
  montoDestajo: number;
};

export type DraftItemLine = {
  key: string;
  itemId: string;
  nombre: string;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
  stock: number;
};

type DraftState = {
  servicios: DraftServiceLine[];
  items: DraftItemLine[];
  addServicio: (line: Omit<DraftServiceLine, "key">) => void;
  addItem: (line: Omit<DraftItemLine, "key">) => void;
  removeServicio: (key: string) => void;
  removeItem: (key: string) => void;
  updateServicio: (key: string, patch: Partial<DraftServiceLine>) => void;
  updateItem: (key: string, patch: Partial<DraftItemLine>) => void;
  clear: () => void;
};

const key = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const useOrderDraftStore = create<DraftState>((set) => ({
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
