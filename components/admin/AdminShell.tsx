"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  RotateCcw,
  FolderTree,
  Apple,
  MapPin,
  Tag,
  Users,
  ShieldAlert,
  LogOut,
  Menu,
  Leaf,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/returns", label: "Returns", icon: RotateCcw },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/products", label: "Products & Stock", icon: Apple },
  { href: "/admin/delivery", label: "Delivery Rules", icon: MapPin },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/audit-logs", label: "Audit Log", icon: ShieldAlert },
];

export function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  async function handleLogout(allDevices = false) {
    await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allDevices }),
    });
    router.push("/");
  }

  return (
    <div className="min-h-screen flex bg-[#F8F8F0] text-[#17281E]">
      <aside
        className={`bg-[#17281E] text-[#F8F8F0] flex flex-col transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          {!collapsed && (
            <Link href="/admin" className="flex items-center gap-2 font-display text-lg font-bold">
              <Leaf className="w-5 h-5 text-[#FFB020]" />
              <span>FreshFruit</span>
            </Link>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-xl hover:bg-white/10 text-white/80"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#245C3A] text-[#FFB020]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {!collapsed && (
            <div className="px-3 text-[11px] text-white/50 truncate">{adminEmail}</div>
          )}
          <button
            onClick={() => handleLogout(false)}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            <LogOut className="w-4 h-4 shrink-0 text-[#D6336C]" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
