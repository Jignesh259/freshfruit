"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, MapPin, User as UserIcon, Heart, Leaf, Menu, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";

interface SearchHit {
  _id: string;
  name: string;
  slug: string;
  images?: { url: string }[];
  variants?: { price: number; discountPrice?: number }[];
}

export function Navbar({
  serviceCity = "Valsad",
  maxRadiusKm = 5,
}: {
  serviceCity?: string;
  maxRadiusKm?: number;
}) {
  const router = useRouter();
  const itemCount = useStore((s) => s.itemCount);
  const setCartOpen = useStore((s) => s.setCartOpen);
  const user = useStore((s) => s.user);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [focused, setFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(q)}&limit=5`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.products || []);
        }
      } catch {
        // ignore
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setFocused(false);
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#245C3A]/10 bg-[#F8F8F0]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#245C3A] text-[#F8F8F0] shadow-sm group-hover:scale-105 transition-transform">
                <Leaf className="w-5 h-5 text-[#FFB020]" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight text-[#245C3A]">
                FreshFruit
              </span>
            </Link>

            <Link
              href="/checkout"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-[#245C3A]/8 px-3 py-1 text-xs font-medium text-[#245C3A] hover:bg-[#245C3A]/15 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#4C9A5F]" />
              <span>
                {serviceCity} · {maxRadiusKm} km radius
              </span>
            </Link>
          </div>

          {/* Search Bar */}
          <div className="relative hidden md:block flex-1 max-w-md">
            <form onSubmit={handleSearchSubmit}>
              <Search className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Alphonso mango, berries, kiwi..."
                className="w-full rounded-full border border-[#245C3A]/15 bg-white/90 pl-10 pr-4 py-2 text-sm text-[#17281E] placeholder:text-[#17281E]/45 focus:outline-none focus:ring-2 focus:ring-[#4C9A5F]/40"
              />
            </form>

            {focused && results.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white shadow-xl border border-[#245C3A]/10 overflow-hidden z-50">
                {results.map((hit) => {
                  const v = hit.variants?.[0];
                  const price = v?.discountPrice && v.discountPrice < v.price ? v.discountPrice : v?.price || 0;
                  return (
                    <Link
                      key={hit._id}
                      href={`/products/${hit.slug}`}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8F8F0] transition-colors"
                    >
                      <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-[#F8F8F0] shrink-0">
                        {hit.images?.[0]?.url && (
                          <Image src={hit.images[0].url} alt={hit.name} fill className="object-cover" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-[#17281E] truncate">{hit.name}</div>
                        <div className="text-xs text-[#4C9A5F] font-semibold">{formatINR(price)}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nav Links + Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#17281E]/80 mr-2">
              <Link href="/shop" className="hover:text-[#245C3A] transition-colors">
                Shop
              </Link>
              <Link href="/shop?seasonal=true" className="hover:text-[#245C3A] transition-colors">
                Seasonal
              </Link>
              <Link href="/orders" className="hover:text-[#245C3A] transition-colors">
                Orders
              </Link>
            </nav>

            <Link
              href="/wishlist"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#245C3A]/10 text-[#245C3A] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-4 h-4" />
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              className="flex items-center gap-2 rounded-full border border-[#245C3A]/15 bg-white/80 px-3 py-1.5 text-sm font-medium text-[#245C3A] hover:bg-white transition-colors"
            >
              <UserIcon className="w-4 h-4" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {user ? user.name.split(" ")[0] : "Sign In"}
              </span>
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 rounded-full bg-[#245C3A] px-3.5 py-2 text-sm font-semibold text-[#F8F8F0] hover:bg-[#1d4b2f] transition-colors shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 text-[#FFB020]" />
              <span className="hidden sm:inline">Basket</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFB020] px-1.5 text-xs font-bold text-[#17281E]">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-xl text-[#245C3A] hover:bg-[#245C3A]/10"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden pb-4 pt-2 border-t border-[#245C3A]/10 space-y-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fresh fruits..."
                className="w-full rounded-full border border-[#245C3A]/15 bg-white pl-10 pr-4 py-2 text-sm"
              />
            </form>
            <div className="flex flex-wrap gap-3 text-sm font-medium">
              <Link href="/shop" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-full bg-white">
                Shop All
              </Link>
              <Link
                href="/shop?seasonal=true"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-1.5 rounded-full bg-white"
              >
                Seasonal
              </Link>
              <Link href="/orders" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-full bg-white">
                My Orders
              </Link>
              <Link href="/wishlist" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-full bg-white">
                Wishlist
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
