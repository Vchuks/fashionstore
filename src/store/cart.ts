"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";

export type CartItem = {
  slug: string;
  name: string;
  price: number;
  size?: string;
  color?: string; // colour id, e.g. "indigo"
  colorName?: string; // shown to the customer, e.g. "Indigo"
  quantity: number;
  palette: [string, string];
  image?: string;
  imageFilter?: string;
  stock: number;
};

// One cart line per product + size + colour.
export const cartKey = (i: { slug: string; size?: string; color?: string }) => `${i.slug}::${i.size ?? ""}::${i.color ?? ""}`;

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, quantity = 1) =>
        set((state) => {
          const key = cartKey(item);
          const existing = state.items.find((i) => cartKey(i) === key);
          if (existing) {
            return {
              items: state.items.map((i) =>
                cartKey(i) === key
                  ? { ...i, quantity: Math.min(i.quantity + quantity, i.stock) }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: Math.min(quantity, item.stock) }] };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              cartKey(i) === key
                ? { ...i, quantity: Math.max(0, Math.min(quantity, i.stock)) }
                : i,
            )
            .filter((i) => i.quantity > 0),
        })),
      remove: (key) =>
        set((state) => ({
          items: state.items.filter((i) => cartKey(i) !== key),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "store-demo-cart" },
  ),
);

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

export function cartCount(items: CartItem[]) {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

// The cart lives in localStorage, which the server can't see.
// Render cart-dependent UI only after the first client render to avoid hydration mismatches.
const noopSubscribe = () => () => {};

export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true, // on the client
    () => false, // on the server and during hydration
  );
}
