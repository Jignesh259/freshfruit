"use client";

import React, { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";
import { useStore } from "@/lib/store";

interface AdminOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  distanceKm?: number;
  createdAt: string;
  deliverySlot?: { label: string };
  shippingAddress?: { fullName: string; phone: string; area: string; pincode: string };
  user?: { name: string; email: string };
}

const STATUSES = ["pending", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"];

function toLocalYmd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AdminOrdersPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  async function load(customFrom = fromDate, customTo = toDate, customSort = sortOrder) {
    const params = new URLSearchParams({ status: filter, sort: customSort });
    if (q.trim()) params.set("q", q.trim());
    if (customFrom) params.set("from", customFrom);
    if (customTo) params.set("to", customTo);

    const res = await fetch(`/api/admin/orders?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }

  useEffect(() => {
    load();
  }, [filter, fromDate, toDate, sortOrder]);

  function applyPreset(preset: "all" | "today" | "7d" | "month") {
    const now = new Date();
    const today = toLocalYmd(now);
    if (preset === "all") {
      setFromDate("");
      setToDate("");
    } else if (preset === "today") {
      setFromDate(today);
      setToDate(today);
    } else if (preset === "7d") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setFromDate(toLocalYmd(start));
      setToDate(today);
    } else if (preset === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setFromDate(toLocalYmd(start));
      setToDate(today);
    }
  }

  async function updateOrder(id: string, payload: Record<string, string>) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      pushToast({ title: "Order updated", tone: "success" });
      load();
    } else {
      pushToast({ title: "Update failed", tone: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Orders &amp; COD Collection</h1>
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Search order # or phone..."
            className="rounded-xl border border-[#245C3A]/15 bg-white px-3.5 py-2 text-sm"
          />
          <button onClick={() => load()} className="rounded-xl bg-[#245C3A] px-4 py-2 text-xs font-bold text-white">
            Search
          </button>
        </div>
      </div>

      {/* Date-wise Filter Bar */}
      <div className="rounded-2xl bg-white p-4 border border-[#245C3A]/10 flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Dates" },
            { id: "today", label: "Today" },
            { id: "7d", label: "Last 7 Days" },
            { id: "month", label: "This Month" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id as "all" | "today" | "7d" | "month")}
              className="rounded-full border border-[#245C3A]/20 bg-[#F8F8F0] px-3 py-1.5 text-xs font-semibold hover:bg-[#245C3A] hover:text-white transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3 ml-auto">
          <div>
            <label className="block text-[11px] font-semibold text-[#17281E]/60">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-0.5 rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#17281E]/60">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-0.5 rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#17281E]/60">Sort</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
              className="mt-0.5 rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3 py-1.5 text-xs font-semibold"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => applyPreset("all")}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#D6336C] hover:bg-[#D6336C]/10"
            >
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {["all", ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
              filter === s ? "bg-[#245C3A] text-white" : "bg-white border border-[#245C3A]/15"
            }`}
          >
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Slot &amp; Distance</th>
              <th className="px-4 py-3">Amount (COD)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#17281E]/60">
                  No orders found for the selected filters.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o._id} className="hover:bg-[#F8F8F0]/50">
                  <td className="px-4 py-3 font-semibold text-[#245C3A]">
                    <div>{o.orderNumber}</div>
                    <div className="text-[11px] font-normal text-[#17281E]/55">
                      {new Date(o.createdAt).toLocaleString("en-IN")}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{o.shippingAddress?.fullName || o.user?.name}</div>
                    <div className="text-xs text-[#17281E]/60">
                      {o.shippingAddress?.phone} · {o.shippingAddress?.area}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>{o.deliverySlot?.label}</div>
                    {o.distanceKm !== undefined && (
                      <div className="text-[#4C9A5F] font-semibold">{o.distanceKm} km</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-bold">{formatINR(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrder(o._id, { status: e.target.value })}
                      className="rounded-lg border border-[#245C3A]/20 bg-[#F8F8F0] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() =>
                        updateOrder(o._id, {
                          paymentStatus: o.paymentStatus === "collected" ? "pending" : "collected",
                        })
                      }
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        o.paymentStatus === "collected"
                          ? "bg-[#4C9A5F]/20 text-[#245C3A]"
                          : "bg-[#FFB020]/25 text-[#17281E]"
                      }`}
                    >
                      {o.paymentStatus === "collected" ? "Collected" : "Mark Collected"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
