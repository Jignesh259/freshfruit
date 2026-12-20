"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { IndianRupee, ShoppingBag, Clock, Users, AlertTriangle, RotateCcw } from "lucide-react";
import { CountUp } from "@/components/motion/ReactBits";
import { formatINR } from "@/lib/utils";

interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    totalCustomers: number;
    lowStockProducts: number;
    pendingReturns: number;
  };
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  topProducts: Array<{ _id: string; name: string; soldCount: number; ratingAvg: number }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold">Dashboard Overview</h1>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/70 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    { label: "Total Revenue", val: data.kpis.totalRevenue, prefix: "₹", icon: IndianRupee, tone: "text-[#245C3A]" },
    { label: "Total Orders", val: data.kpis.totalOrders, icon: ShoppingBag, tone: "text-[#4C9A5F]" },
    { label: "Active Orders", val: data.kpis.pendingOrders, icon: Clock, tone: "text-[#FFB020]" },
    { label: "Customers", val: data.kpis.totalCustomers, icon: Users, tone: "text-[#245C3A]" },
    { label: "Low Stock Alerts", val: data.kpis.lowStockProducts, icon: AlertTriangle, tone: "text-[#D6336C]" },
    { label: "Pending Returns", val: data.kpis.pendingReturns, icon: RotateCcw, tone: "text-[#D6336C]" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#17281E]">Orchard Overview</h1>
        <p className="text-sm text-[#17281E]/60 mt-1">Real-time store performance &amp; COD fulfillment</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl bg-white p-5 border border-[#245C3A]/10 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#17281E]/60">
                <span>{c.label}</span>
                <Icon className={`w-4 h-4 ${c.tone}`} />
              </div>
              <div className="font-display text-3xl font-bold text-[#17281E] mt-2">
                <CountUp to={c.val} prefix={c.prefix || ""} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl bg-white p-6 border border-[#245C3A]/10 shadow-xs">
          <h2 className="font-display text-lg font-bold mb-4">30-Day Revenue</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5eadf" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(Number(v))} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#245C3A"
                  fill="#4C9A5F"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white p-6 border border-[#245C3A]/10 shadow-xs">
          <h2 className="font-display text-lg font-bold mb-4">Top Fruits</h2>
          <div className="space-y-3">
            {data.topProducts.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-sm py-2 border-b border-[#245C3A]/8 last:border-0">
                <span className="font-medium truncate pr-2">{p.name}</span>
                <span className="text-xs font-bold text-[#245C3A] shrink-0">{p.soldCount} sold</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
