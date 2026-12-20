import type { Metadata } from "next";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export const metadata: Metadata = {
  title: "Return & Freshness Policy",
  description: "24-hour freshness guarantee and photo-verified return/replacement policy at FreshFruit.",
  alternates: { canonical: "/return-policy" },
};

export default function ReturnPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
          24-Hour Freshness &amp; Return Policy
        </h1>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          If any fruit arrives damaged, overripe, or incorrect, you can raise a return or replacement
          request from your <strong>My Orders</strong> page within 24 hours of delivery.
        </p>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          For damaged or spoiled items, attach a quick photo so our team can approve a replacement or
          cash/UPI refund immediately.
        </p>
      </main>
      <Footer />
    </div>
  );
}
