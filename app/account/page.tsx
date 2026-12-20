"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, Package, Heart, User as UserIcon } from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { useStore } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const { user, setUser, pushToast } = useStore();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    pushToast({ title: "Signed out", tone: "info" });
    router.push("/");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-10">
        {!user ? (
          <div className="rounded-3xl bg-white p-10 border border-[#245C3A]/10 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold">Sign in to your account</h1>
            <Link
              href="/login"
              className="inline-block rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-bold text-white"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl bg-white p-8 border border-[#245C3A]/10 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-[#245C3A] text-[#FFB020] flex items-center justify-center">
                  <UserIcon className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#17281E]">{user.name}</h1>
                  <p className="text-sm text-[#17281E]/65">{user.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full border border-[#D6336C]/30 px-4 py-2 text-xs font-semibold text-[#D6336C] hover:bg-[#D6336C]/10"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-[#245C3A]/10">
              <Link
                href="/orders"
                className="flex items-center gap-3 rounded-2xl bg-[#F8F8F0] p-4 hover:bg-[#245C3A]/10 transition-colors"
              >
                <Package className="w-5 h-5 text-[#245C3A]" />
                <div>
                  <div className="font-semibold text-sm">Orders &amp; Returns</div>
                  <div className="text-xs text-[#17281E]/60">Track COD deliveries or request returns</div>
                </div>
              </Link>
              <Link
                href="/wishlist"
                className="flex items-center gap-3 rounded-2xl bg-[#F8F8F0] p-4 hover:bg-[#245C3A]/10 transition-colors"
              >
                <Heart className="w-5 h-5 text-[#D6336C]" />
                <div>
                  <div className="font-semibold text-sm">Saved Wishlist</div>
                  <div className="text-xs text-[#17281E]/60">Your favorite orchard fruits</div>
                </div>
              </Link>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
