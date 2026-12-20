"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, ShieldCheck, Truck, Plus, Minus, Heart } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";
import { Magnet } from "@/components/motion/ReactBits";
import { ProductCard, ProductCardData } from "@/components/store/ProductCard";
import { WhatsAppShareButton } from "@/components/store/WhatsAppShareButton";

interface ProductDetailProps {
  product: {
    _id: string;
    name: string;
    slug: string;
    origin?: string;
    description?: string;
    images: { url: string }[];
    nutrition: { label: string; value: string }[];
    variants: Array<{
      _id: string;
      label: string;
      price: number;
      discountPrice?: number;
      stock: number;
    }>;
    ratingAvg: number;
    ratingCount: number;
    category?: { name: string; slug: string };
  };
  reviews: Array<{
    _id: string;
    rating: number;
    comment: string;
    isVerifiedPurchase: boolean;
    createdAt: string;
    user?: { name: string };
  }>;
  related: ProductCardData[];
}

export function ProductDetailClient({ product, reviews: initialReviews, related }: ProductDetailProps) {
  const addToCart = useStore((s) => s.addToCart);
  const pushToast = useStore((s) => s.pushToast);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const variant = product.variants[selectedIdx] || product.variants[0];
  const hasDiscount =
    variant?.discountPrice !== undefined &&
    variant?.discountPrice !== null &&
    variant.discountPrice < variant.price;
  const sellingPrice = hasDiscount ? variant.discountPrice! : variant?.price || 0;

  async function handleAddToCart() {
    if (!variant || variant.stock <= 0 || adding) return;
    setAdding(true);
    await addToCart(product._id, variant._id, qty);
    setAdding(false);
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    const res = await fetch(`/api/products/${product.slug}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment }),
    });
    const data = await res.json();
    setSubmittingReview(false);
    if (!res.ok) {
      pushToast({ title: "Review not submitted", description: data.error, tone: "error" });
      return;
    }
    pushToast({ title: "Thank you!", description: "Your review is live.", tone: "success" });
    setComment("");
    const refreshed = await fetch(`/api/products/${product.slug}`);
    if (refreshed.ok) {
      const rData = await refreshed.json();
      setReviews(rData.reviews || []);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 pb-24 md:pb-12">
      <div className="text-xs text-[#17281E]/60 mb-6 flex items-center gap-2">
        <Link href="/" className="hover:text-[#245C3A]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#245C3A]">
          Shop
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-[#245C3A]">
              {product.category.name}
            </Link>
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Image */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-white border border-[#245C3A]/10 shadow-sm">
            {product.images?.[0]?.url && (
              <Image
                src={product.images[0].url}
                alt={product.name}
                fill
                priority
                className="object-cover"
              />
            )}
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#4C9A5F]">
              <span>{product.origin || "Local Orchard"}</span>
              {product.ratingAvg > 0 && (
                <span className="inline-flex items-center gap-1 text-[#245C3A]">
                  <Star className="w-3.5 h-3.5 fill-[#FFB020] text-[#FFB020]" />
                  {product.ratingAvg.toFixed(1)} ({product.ratingCount} reviews)
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E] mt-1">
              {product.name}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#17281E]/75 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Variants */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#17281E]/55 mb-2">
              Select Pack Size
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v, idx) => (
                <button
                  key={v._id}
                  onClick={() => setSelectedIdx(idx)}
                  className={`rounded-2xl px-4 py-2.5 text-sm font-semibold border transition-all ${
                    idx === selectedIdx
                      ? "bg-[#245C3A] text-white border-[#245C3A] shadow-sm"
                      : "bg-white text-[#17281E] border-[#245C3A]/15 hover:border-[#245C3A]/40"
                  }`}
                >
                  {v.label} · {formatINR(v.discountPrice && v.discountPrice < v.price ? v.discountPrice : v.price)}
                </button>
              ))}
            </div>
          </div>

          {/* Price + Qty + Add */}
          <div className="rounded-2xl bg-white p-5 border border-[#245C3A]/10 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-[#245C3A]">
                {formatINR(sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-base text-[#17281E]/45 line-through">
                  {formatINR(variant.price)}
                </span>
              )}
              <span className="ml-auto text-xs font-semibold text-[#4C9A5F]">
                {variant.stock > 0 ? `${variant.stock} in stock` : "Out of stock"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#245C3A]/20 bg-[#F8F8F0] px-2 py-1">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2 hover:text-[#245C3A]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-bold">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(variant.stock || 10, q + 1))}
                  className="p-2 hover:text-[#245C3A]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Magnet className="flex-1">
                <button
                  onClick={handleAddToCart}
                  disabled={variant.stock <= 0 || adding}
                  className="w-full rounded-full bg-[#245C3A] py-3.5 px-6 text-sm font-bold text-white hover:bg-[#1d4b2f] disabled:bg-gray-300 transition-colors shadow-md"
                >
                  {variant.stock <= 0
                    ? "Currently Out of Stock"
                    : adding
                    ? "Adding..."
                    : `Add to Basket · ${formatINR(sellingPrice * qty)}`}
                </button>
              </Magnet>
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-[#17281E]/70">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#4C9A5F]" /> Cash on Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#FFB020]" /> 24h Freshness Guarantee
              </span>
            </div>

            <div className="pt-2 border-t border-[#245C3A]/10">
              <WhatsAppShareButton title={product.name} price={sellingPrice} slug={product.slug} />
            </div>
          </div>

          {/* Nutrition */}
          {product.nutrition && product.nutrition.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {product.nutrition.map((n) => (
                <div key={n.label} className="rounded-2xl bg-white p-3.5 border border-[#245C3A]/10">
                  <div className="text-xs text-[#17281E]/55">{n.label}</div>
                  <div className="font-semibold text-sm text-[#245C3A] mt-0.5">{n.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#245C3A]/10">
          <h2 className="font-display text-xl font-bold text-[#17281E]">Write a Review</h2>
          <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRating(r)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      r <= rating ? "fill-[#FFB020] text-[#FFB020]" : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the sweetness, ripeness, and packaging?"
              className="w-full rounded-2xl border border-[#245C3A]/15 bg-[#F8F8F0] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4C9A5F]/40"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4b2f]"
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#17281E]">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 text-sm text-[#17281E]/60">
              No reviews yet. Be the first to review {product.name}!
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl bg-white p-5 border border-[#245C3A]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-[#17281E]">
                    {rev.user?.name || "Verified Customer"}
                  </div>
                  <div className="flex items-center gap-1 text-[#FFB020]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#17281E]/80">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold text-[#17281E] mb-6">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky mobile Add to Cart bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-white/95 backdrop-blur-md border-t border-[#245C3A]/10 px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#17281E]/60">{variant.label}</div>
          <div className="font-display text-lg font-bold text-[#245C3A]">{formatINR(sellingPrice * qty)}</div>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={variant.stock <= 0 || adding}
          className="rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-bold text-white"
        >
          {variant.stock <= 0 ? "Sold out" : "Add to Basket"}
        </button>
      </div>
    </div>
  );
}
