"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { CartDrawer } from "@/components/store/CartDrawer";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const fetchCart = useStore((s) => s.fetchCart);
  const fetchMe = useStore((s) => s.fetchMe);
  const toasts = useStore((s) => s.toasts);
  const dismissToast = useStore((s) => s.dismissToast);

  const [mounted, setMounted] = React.useState(false);

  useEffect(() => {
    setMounted(true);
    fetchCart();
    fetchMe();
  }, [fetchCart, fetchMe]);

  return (
    <>
      {children}
      <CartDrawer />
      {mounted && (
        <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#17281E] text-[#F8F8F0] px-4 py-3 shadow-xl border border-white/10"
            >
              {t.tone === "error" ? (
                <AlertCircle className="w-5 h-5 text-[#D6336C] shrink-0 mt-0.5" />
              ) : t.tone === "info" ? (
                <Info className="w-5 h-5 text-[#FFB020] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[#4C9A5F] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-sm">
                <div className="font-semibold">{t.title}</div>
                {t.description && <div className="text-xs text-white/75 mt-0.5">{t.description}</div>}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-white/60 hover:text-white p-0.5"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        </div>
      )}
    </>
  );
}
