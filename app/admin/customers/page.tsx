"use client";

import React, { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface CustomerRow {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  stats: { orders: number; spent: number };
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Customers</h1>
      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold">{c.name}</td>
                <td className="px-4 py-3">{c.email}</td>
                <td className="px-4 py-3">{c.phone || "—"}</td>
                <td className="px-4 py-3">{c.stats.orders}</td>
                <td className="px-4 py-3 font-bold text-[#245C3A]">{formatINR(c.stats.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
