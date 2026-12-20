"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, RotateCcw, XCircle, Camera } from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";

interface OrderDoc {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  deliverySlot?: { label: string };
  items: Array<{
    product: string;
    variantId?: string;
    name: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
  }>;
}

export default function OrdersPage() {
  const { user, authLoaded, pushToast } = useStore();
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [returnOrder, setReturnOrder] = useState<OrderDoc | null>(null);
  const [reason, setReason] = useState<"damaged" | "rotten" | "wrong_item" | "quality" | "missing">("damaged");
  const [note, setNote] = useState("");
  const [photoData, setPhotoData] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadOrders() {
    setLoading(true);
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (authLoaded && user) loadOrders();
    else if (authLoaded) setLoading(false);
  }, [authLoaded, user]);

  async function handleCancel(orderId: string) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: "Cannot cancel", description: data.error, tone: "error" });
      return;
    }
    pushToast({ title: "Order cancelled", description: "Stock has been restored.", tone: "success" });
    loadOrders();
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoData(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function handleSubmitReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnOrder) return;
    setSubmitting(true);
    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: returnOrder._id,
        items: [
          {
            product: returnOrder.items[0].product,
            variantId: returnOrder.items[0].variantId,
            quantity: returnOrder.items[0].quantity,
            reason,
          },
        ],
        note,
        photos: photoData ? [{ url: photoData }] : [],
        resolution: "refund",
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      pushToast({ title: "Return failed", description: data.error, tone: "error" });
      return;
    }
    pushToast({
      title: "Return Submitted",
      description: `Request ${data.returnRequest.returnNumber} is under review.`,
      tone: "success",
    });
    setReturnOrder(null);
    setNote("");
    setPhotoData("");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-display text-3xl font-bold text-[#17281E] mb-6">My Orders</h1>

        {!user && authLoaded ? (
          <div className="rounded-3xl bg-white p-10 border border-[#245C3A]/10 text-center space-y-4">
            <p className="text-sm text-[#17281E]/70">Sign in to view your order history and track deliveries.</p>
            <Link
              href="/login"
              className="inline-block rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-bold text-white"
            >
              Sign In
            </Link>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 rounded-3xl bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl bg-white p-12 border border-[#245C3A]/10 text-center space-y-3">
            <Package className="w-10 h-10 text-[#245C3A]/40 mx-auto" />
            <p className="font-display text-xl font-semibold">No orders yet</p>
            <Link
              href="/shop"
              className="inline-block rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-bold text-white"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="rounded-3xl bg-white p-6 border border-[#245C3A]/10 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display text-lg font-bold text-[#245C3A]">{ord.orderNumber}</div>
                    <div className="text-xs text-[#17281E]/55">
                      {new Date(ord.createdAt).toLocaleString("en-IN")} · {ord.deliverySlot?.label}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#245C3A]/10 px-3 py-1 text-xs font-bold uppercase text-[#245C3A]">
                      {ord.status.replace(/_/g, " ")}
                    </span>
                    <span className="font-display text-lg font-bold text-[#17281E]">
                      {formatINR(ord.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="text-sm text-[#17281E]/80 space-y-1 border-t border-[#245C3A]/10 pt-3">
                  {ord.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {it.name} ({it.variantLabel}) × {it.quantity}
                      </span>
                      <span>{formatINR(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  {["pending", "confirmed"].includes(ord.status) && (
                    <button
                      onClick={() => handleCancel(ord._id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D6336C]/30 px-4 py-1.5 text-xs font-semibold text-[#D6336C] hover:bg-[#D6336C]/10"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel Order
                    </button>
                  )}
                  {ord.status === "delivered" && (
                    <button
                      onClick={() => setReturnOrder(ord)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#245C3A]/25 px-4 py-1.5 text-xs font-semibold text-[#245C3A] hover:bg-[#245C3A]/10"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Request Return / Replacement
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Return Request Modal */}
        {returnOrder && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmitReturn}
              className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            >
              <h2 className="font-display text-xl font-bold text-[#17281E]">
                Return Request · {returnOrder.orderNumber}
              </h2>
              <div>
                <label className="text-xs font-semibold text-[#17281E]/70">Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as typeof reason)}
                  className="mt-1 w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3 py-2 text-sm"
                >
                  <option value="damaged">Damaged / Bruised</option>
                  <option value="rotten">Overripe / Rotten</option>
                  <option value="wrong_item">Wrong Item Delivered</option>
                  <option value="quality">Quality Issue</option>
                  <option value="missing">Missing Item</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17281E]/70">
                  Photo (Required for damaged/rotten)
                </label>
                <label className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-[#245C3A]/30 bg-[#F8F8F0] px-4 py-3 text-xs cursor-pointer">
                  <Camera className="w-4 h-4 text-[#245C3A]" />
                  <span>{photoData ? "Photo attached" : "Upload fruit photo"}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Describe the issue..."
                className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] p-3 text-sm"
              />
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setReturnOrder(null)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-[#17281E]/70"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#245C3A] px-5 py-2 text-xs font-bold text-white"
                >
                  {submitting ? "Submitting..." : "Submit Return"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
