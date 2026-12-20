"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, Star, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";
import { Magnet } from "@/components/motion/ReactBits";

export interface ProductCardData {
  _id: string;
  name: string;
  slug: string;
  origin?: string;
  images?: { url: string }[];
  isSeasonal?: boolean;
  ratingAvg?: number;
  variants: Array<{
    _id: string;
    label: string;
    price: number;
    discountPrice?: number;
    stock: number;
  }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const addToCart = useStore((s) => s.addToCart);
  const pushToast = useStore((s) => s.pushToast);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [adding, setAdding] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const variant = product.variants[selectedIdx] || product.variants[0];
  if (!variant) return null;

  const hasDiscount =
    variant.discountPrice !== undefined &&
    variant.discountPrice !== null &&
    variant.discountPrice < variant.price;
  const sellingPrice = hasDiscount ? variant.discountPrice! : variant.price;
  const discountPct = hasDiscount
    ? Math.round(((variant.price - sellingPrice) / variant.price) * 100)
    : 0;

  async function handleAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (variant.stock <= 0 || adding) return;
    setAdding(true);
    await addToCart(product._id, variant._id, 1);
    setAdding(false);
  }

  async function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product._id }),
    });
    if (res.status === 401) {
      pushToast({ title: "Sign in to save", description: "Create an account to save favorites.", tone: "info" });
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setWishlisted(data.added);
      pushToast({
        title: data.added ? "Saved to wishlist" : "Removed from wishlist",
        tone: "success",
      });
    }
  }

  return (
    <div className="group flex flex-col rounded-2xl bg-white border border-[#245C3A]/10 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
      <Link href={`/products/${product.slug}`} className="relative aspect-[4/3] w-full overflow-hidden bg-[#F8F8F0]">
        {product.images?.[0]?.url ? (
          <Image
            src={product.images[0].url}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : null}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-[#D6336C] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
              {discountPct}% OFF
            </span>
          )}
          {product.isSeasonal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB020] px-2.5 py-0.5 text-[11px] font-bold text-[#17281E]">
              <Sparkles className="w-3 h-3" /> Seasonal
            </span>
          )}
        </div>

        <button
          onClick={handleWishlist}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#17281E] hover:text-[#D6336C] shadow-xs transition-colors"
          aria-label="Toggle wishlist"
        >
          <Heart className={`w-4 h-4 ${wishlisted ? "fill-[#D6336C] text-[#D6336C]" : ""}`} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#17281E]/55">
          <span className="truncate">{product.origin || "Local Orchard"}</span>
          {product.ratingAvg ? (
            <span className="inline-flex items-center gap-0.5 font-semibold text-[#245C3A]">
              <Star className="w-3.5 h-3.5 fill-[#FFB020] text-[#FFB020]" />
              {product.ratingAvg.toFixed(1)}
            </span>
          ) : null}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 font-display text-base font-semibold text-[#17281E] hover:text-[#245C3A] line-clamp-1"
        >
          {product.name}
        </Link>

        {/* Unit selector */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {product.variants.map((v, idx) => (
            <button
              key={v._id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                idx === selectedIdx
                  ? "bg-[#245C3A] text-white"
                  : "bg-[#F8F8F0] text-[#17281E]/75 hover:bg-[#245C3A]/10"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div>
            <div className="font-display text-lg font-bold text-[#245C3A]">
              {formatINR(sellingPrice)}
            </div>
            {hasDiscount && (
              <div className="text-xs text-[#17281E]/45 line-through">{formatINR(variant.price)}</div>
            )}
          </div>

          <Magnet>
            <button
              onClick={handleAdd}
              disabled={variant.stock <= 0 || adding}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4C9A5F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#245C3A] disabled:bg-gray-300 disabled:text-gray-500 transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{variant.stock <= 0 ? "Sold out" : adding ? "Adding" : "Add"}</span>
            </button>
          </Magnet>
        </div>
      </div>
    </div>
  );
}
