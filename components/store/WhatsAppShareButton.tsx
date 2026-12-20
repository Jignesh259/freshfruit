"use client";

import React from "react";
import { Share2, MessageCircle } from "lucide-react";

export function WhatsAppShareButton({
  title,
  price,
  slug,
  city = "Valsad",
  pathPrefix = "/fruit",
}: {
  title: string;
  price: number;
  slug: string;
  city?: string;
  pathPrefix?: string;
}) {
  function getShareUrl() {
    const base =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    return `${base}${pathPrefix}/${slug}?utm_source=whatsapp&utm_medium=share`;
  }

  function getMessage() {
    const url = getShareUrl();
    return `${title} – ₹${price}\nFresh fruits delivery in ${city} (Cash on Delivery)\n${url}`;
  }

  async function handleNativeShare() {
    const url = getShareUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${title} – ₹${price} | FreshFruit`,
          text: `Fresh ${title} in ${city} (COD)`,
          url,
        });
        return;
      } catch {
        // user cancelled or unsupported -> fallback below
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(getMessage())}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-2 rounded-full border border-[#245C3A]/20 bg-[#F8F8F0] px-4 py-2 text-xs font-semibold text-[#245C3A] hover:bg-[#245C3A]/10 transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>Share</span>
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(getMessage())}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full bg-[#25D366]/15 border border-[#25D366]/35 px-4 py-2 text-xs font-semibold text-[#128C7E] hover:bg-[#25D366]/25 transition-colors"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span>Share on WhatsApp</span>
      </a>
    </div>
  );
}
