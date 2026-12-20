"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";

interface CouponItem {
  _id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrderAmount: number;
  usedCount: number;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "flat">("percent");
  const [value, setValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(299);

  async function load() {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) setCoupons((await res.json()).coupons || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, type, value, minOrderAmount, isActive: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: "Error", description: data.error, tone: "error" });
      return;
    }
    setCode("");
    pushToast({ title: "Coupon created", tone: "success" });
    load();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Coupons</h1>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 grid sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="text-xs font-semibold">Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="MANGO20"
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm uppercase"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "percent" | "flat")}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold">Value</label>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Min Order (₹)</label>
          <input
            type="number"
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#245C3A] px-4 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="w-4 h-4" /> Create
        </button>
      </form>

      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Used</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-bold text-[#245C3A]">{c.code}</td>
                <td className="px-4 py-3">{c.type === "percent" ? `${c.value}%` : `₹${c.value}`}</td>
                <td className="px-4 py-3">₹{c.minOrderAmount}</td>
                <td className="px-4 py-3">{c.usedCount}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(c._id)} className="text-[#D6336C]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
