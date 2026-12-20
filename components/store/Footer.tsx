"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Leaf, ArrowRight, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";

export function Footer({ serviceCity = "Valsad" }: { serviceCity?: string }) {
  const pushToast = useStore((s) => s.pushToast);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const citySlug = serviceCity.trim().toLowerCase().replace(/\s+/g, "-");

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setEmail("");
      pushToast({ title: "Subscribed!", description: data.message, tone: "success" });
    } else {
      pushToast({ title: "Error", description: data.error, tone: "error" });
    }
  }

  return (
    <footer className="bg-[#17281E] text-[#F8F8F0] mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#245C3A]">
              <Leaf className="w-5 h-5 text-[#FFB020]" />
            </span>
            <span className="font-display text-2xl font-bold">FreshFruit</span>
          </div>
          <p className="text-sm text-white/70 max-w-md leading-relaxed">
            Hand-picked seasonal harvests, cold-chain berries, and organic orchard boxes delivered fresh across{" "}
            {serviceCity} and nearby areas with convenient Cash on Delivery.
          </p>

          <form onSubmit={handleSubscribe} className="flex max-w-sm gap-2 pt-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Get weekly harvest alerts..."
              className="flex-1 rounded-full bg-white/10 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#FFB020]"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFB020] px-4 py-2.5 text-sm font-semibold text-[#17281E] hover:bg-[#f0a314] transition-colors"
            >
              <span>Join</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hi FreshFruit! I'd like to order fresh fruits in ${serviceCity}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366]/20 border border-[#25D366]/40 px-4 py-2 text-xs font-semibold text-[#86efac] hover:bg-[#25D366]/30 transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> Order on WhatsApp
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-sm uppercase tracking-wider text-white/50 mb-4">Storefront</h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link href="/shop" className="hover:text-[#FFB020]">
                All Fruits
              </Link>
            </li>
            <li>
              <Link href="/shop?seasonal=true" className="hover:text-[#FFB020]">
                Seasonal Harvest
              </Link>
            </li>
            <li>
              <Link href={`/fruit-delivery-${citySlug}`} className="hover:text-[#FFB020]">
                Delivery in {serviceCity}
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[#FFB020]">
                Orchard Journal
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-sm uppercase tracking-wider text-white/50 mb-4">Policies &amp; Care</h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link href="/orders" className="hover:text-[#FFB020]">
                Track Orders
              </Link>
            </li>
            <li>
              <Link href="/delivery-area" className="hover:text-[#FFB020]">
                Delivery Area
              </Link>
            </li>
            <li>
              <Link href="/return-policy" className="hover:text-[#FFB020]">
                Return Policy
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#FFB020]">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[#FFB020]">
                Privacy &amp; Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">
        © {new Date().getFullYear()} FreshFruit · {serviceCity} Local Orchard Delivery · Cash on Delivery Only
      </div>
    </footer>
  );
}
