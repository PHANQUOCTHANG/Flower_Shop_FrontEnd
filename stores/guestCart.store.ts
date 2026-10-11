"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItemResponse, ProductItem } from "@/types/cart";

// Giỏ hàng khách vãng lai — lưu ở trình duyệt, gộp vào giỏ tài khoản khi đăng nhập.
// Mỗi dòng giữ ảnh chụp sản phẩm để hiển thị; giá/tồn thật được server tính lại khi gộp.

const MAX_LINES = 50;
const MAX_QTY = 50;

export interface GuestCartProduct extends ProductItem {
  slug?: string;
}

interface GuestCartState {
  items: CartItemResponse[];
  addItem: (product: GuestCartProduct, quantity: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
  toMergePayload: () => { productId: string; quantity: number }[];
}

const clampQty = (q: number, max?: number | null) =>
  Math.max(1, Math.min(MAX_QTY, max != null ? Math.min(q, max) : q));

export const useGuestCartStore = create<GuestCartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity) =>
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product.id === product.id
                  ? { ...i, product: { ...i.product, ...product }, quantity: clampQty(i.quantity + quantity, product.stockQuantity) }
                  : i,
              ),
            };
          }
          if (state.items.length >= MAX_LINES) return state;
          return {
            items: [
              ...state.items,
              { id: `guest-${product.id}`, product, quantity: clampQty(quantity, product.stockQuantity) },
            ],
          };
        }),

      updateQuantity: (productId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.product.id !== productId)
              : state.items.map((i) =>
                  i.product.id === productId ? { ...i, quantity: clampQty(quantity, i.product.stockQuantity) } : i,
                ),
        })),

      removeItem: (productId) => set((state) => ({ items: state.items.filter((i) => i.product.id !== productId) })),

      clear: () => set({ items: [] }),

      toMergePayload: () => get().items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    }),
    {
      name: "guest-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
