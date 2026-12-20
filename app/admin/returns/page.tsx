"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";

interface ReturnItem {
  _id: string;
  returnNumber: string;
  status: string;
  note?: string;
  photos?: { url: string }[];
  order?: { orderNumber: string; totalAmount: number };
  user?: { name: string; email: string; phone?: string };
  items: Array<{ product: string; name: string; quantity: number; reason: string; restock: boolean }>;
  refund?: { amount?: number; method?: string; reference?: string };
}

export default function AdminReturnsPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [returns, setReturns] = useState<ReturnItem[]>([]);
  const [refundRef, setRefundRef] = useState<Record<string, string>>({});
  const [refundAmt, setRefundAmt] = useState<Record<string, string>>({});
  const [refundMethod, setRefundMethod] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/admin/returns", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setReturns(data.returns || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAction(id: string, payload: Record<string, unknown>) {
    const res = await fetch(`/api/admin/returns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      pushToast({ title: "Return updated", tone: "success" });
      load();
    } else {
      pushToast({ title: "Update failed", tone: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Returns &amp; Refunds</h1>

      <div className="space-y-4">
        {returns.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#17281E]/60">
            No return requests yet.
          </div>
        ) : (
          returns.map((r) => (
            <div key={r._id} className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-lg font-bold text-[#245C3A]">
                    {r.returnNumber} · Order {r.order?.orderNumber}
                  </div>
                  <div className="text-xs text-[#17281E]/60">
                    {r.user?.name} ({r.user?.email})
                  </div>
                </div>
                <span className="rounded-full bg-[#245C3A]/10 px-3 py-1 text-xs font-bold uppercase text-[#245C3A]">
                  {r.status}
                </span>
              </div>

              <div className="text-sm space-y-1">
                {r.items.map((it, i) => (
                  <div key={i}>
                    {it.name} × {it.quantity} — <strong className="text-[#D6336C]">{it.reason}</strong>
                  </div>
                ))}
                {r.note && <p className="text-xs text-[#17281E]/70">Customer note: {r.note}</p>}
              </div>

              {r.photos && r.photos.length > 0 && (
                <div className="flex gap-3">
                  {r.photos.map((p, idx) => (
                    <img
                      key={idx}
                      src={p.url}
                      alt="Return proof"
                      className="h-24 w-24 object-cover rounded-xl border border-[#245C3A]/15"
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#245C3A]/10">
                <button
                  onClick={() => handleAction(r._id, { status: "approved" })}
                  className="rounded-full bg-[#4C9A5F] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleAction(r._id, { status: "rejected", adminNote: "Outside policy" })}
                  className="rounded-full bg-[#D6336C] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Reject
                </button>
                <input
                  type="number"
                  placeholder="Refund ₹"
                  value={refundAmt[r._id] || ""}
                  onChange={(e) => setRefundAmt({ ...refundAmt, [r._id]: e.target.value })}
                  className="w-24 rounded-lg border px-2.5 py-1 text-xs"
                />
                <select
                  value={refundMethod[r._id] || "upi"}
                  onChange={(e) => setRefundMethod({ ...refundMethod, [r._id]: e.target.value })}
                  className="rounded-lg border px-2 py-1 text-xs"
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="store_credit">Store Credit</option>
                </select>
                <input
                  placeholder="Ref ID"
                  value={refundRef[r._id] || ""}
                  onChange={(e) => setRefundRef({ ...refundRef, [r._id]: e.target.value })}
                  className="w-32 rounded-lg border px-2.5 py-1 text-xs"
                />
                <button
                  onClick={() =>
                    handleAction(r._id, {
                      status: "refunded",
                      refund: {
                        amount: Number(refundAmt[r._id] || r.order?.totalAmount || 0),
                        method: refundMethod[r._id] || "upi",
                        reference: refundRef[r._id] || "",
                      },
                    })
                  }
                  className="rounded-full bg-[#245C3A] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Mark Refunded
                </button>
              </div>
              {r.refund?.amount && (
                <div className="text-xs font-semibold text-[#4C9A5F]">
                  Refunded {formatINR(r.refund.amount)} via {r.refund.method} ({r.refund.reference || "N/A"})
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
