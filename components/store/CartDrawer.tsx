"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const { cartOpen, setCartOpen, items, subtotal, updateCartQty, removeFromCart } = useStore();

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[#F8F8F0] shadow-2xl flex flex-col border-l border-[#245C3A]/10"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#245C3A]/10 bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#245C3A]" />
                <h2 className="font-display text-lg font-semibold text-[#17281E]">Your Fruit Basket</h2>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#245C3A]/10 text-[#17281E]"
                aria-label="Close basket"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <div className="w-16 h-16 rounded-2xl bg-[#245C3A]/10 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#245C3A]" />
                  </div>
                  <p className="font-display text-lg font-semibold text-[#17281E]">Your basket is empty</p>
                  <p className="text-sm text-[#17281E]/60 mt-1 max-w-xs">
                    Explore today&apos;s orchard harvest and add fresh fruits for Cash on Delivery.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4b2f]"
                  >
                    Browse Fruits
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="flex gap-3.5 rounded-2xl bg-white p-3.5 shadow-xs border border-[#245C3A]/8"
                  >
                    <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-[#F8F8F0] shrink-0">
                      {item.image && (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="font-semibold text-sm text-[#17281E] truncate hover:text-[#245C3A]"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.productId, item.variantId)}
                          className="text-[#17281E]/40 hover:text-[#D6336C]"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-xs text-[#17281E]/60 mt-0.5">{item.variantLabel}</div>
                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center rounded-full border border-[#245C3A]/15 bg-[#F8F8F0]">
                          <button
                            onClick={() => updateCartQty(item.productId, item.variantId, item.quantity - 1)}
                            className="p-1.5 hover:text-[#245C3A]"
                            aria-label="Decrease"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(item.productId, item.variantId, item.quantity + 1)}
                            className="p-1.5 hover:text-[#245C3A]"
                            aria-label="Increase"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-semibold text-sm text-[#245C3A]">
                          {formatINR(item.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#245C3A]/10 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#17281E]/70">Subtotal</span>
                  <span className="font-display text-xl font-bold text-[#245C3A]">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#4C9A5F] font-medium">
                  Cash on Delivery available · Free delivery check at checkout
                </p>
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#245C3A] py-3.5 text-sm font-semibold text-white hover:bg-[#1d4b2f] transition-colors shadow-md"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
