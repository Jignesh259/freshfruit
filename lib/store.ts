"use client";

import { create } from "zustand";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  variantId: string;
  variantLabel: string;
  price: number;
  unitPrice: number;
  stock: number;
  quantity: number;
  lineTotal: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "error" | "info";
}

interface StoreState {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
  cartOpen: boolean;
  user: AuthUser | null;
  authLoaded: boolean;
  toasts: ToastItem[];
  setCartOpen: (open: boolean) => void;
  setUser: (user: AuthUser | null) => void;
  fetchCart: () => Promise<void>;
  fetchMe: () => Promise<void>;
  addToCart: (productId: string, variantId: string, quantity?: number) => Promise<boolean>;
  updateCartQty: (productId: string, variantId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string, variantId: string) => Promise<void>;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  items: [],
  subtotal: 0,
  itemCount: 0,
  cartOpen: false,
  user: null,
  authLoaded: false,
  toasts: [],

  setCartOpen: (open) => set({ cartOpen: open }),
  setUser: (user) => set({ user, authLoaded: true }),

  pushToast: (toast) => {
    const id = Math.random().toString(36).slice(2, 9);
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3400);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  fetchCart: async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      set({
        items: data.items || [],
        subtotal: data.subtotal || 0,
        itemCount: data.itemCount || 0,
      });
    } catch {
      // ignore
    }
  },

  fetchMe: async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      set({ user: data.user || null, authLoaded: true });
    } catch {
      set({ user: null, authLoaded: true });
    }
  },

  addToCart: async (productId, variantId, quantity = 1) => {
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId, quantity, mode: "add" }),
      });
      const data = await res.json();
      if (!res.ok) {
        get().pushToast({ title: "Could not add", description: data.error, tone: "error" });
        return false;
      }
      set({
        items: data.items || [],
        subtotal: data.subtotal || 0,
        itemCount: data.itemCount || 0,
      });
      get().pushToast({ title: "Added to basket", description: "Freshly reserved for you.", tone: "success" });
      return true;
    } catch {
      get().pushToast({ title: "Network error", tone: "error" });
      return false;
    }
  },

  updateCartQty: async (productId, variantId, quantity) => {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, variantId, quantity, mode: "set" }),
    });
    const data = await res.json();
    if (!res.ok) {
      get().pushToast({ title: "Stock limit", description: data.error, tone: "error" });
      return;
    }
    set({
      items: data.items || [],
      subtotal: data.subtotal || 0,
      itemCount: data.itemCount || 0,
    });
  },

  removeFromCart: async (productId, variantId) => {
    const res = await fetch(`/api/cart?productId=${productId}&variantId=${variantId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      set({
        items: data.items || [],
        subtotal: data.subtotal || 0,
        itemCount: data.itemCount || 0,
      });
    }
  },
}));
