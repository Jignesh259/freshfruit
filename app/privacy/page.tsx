import type { Metadata } from "next";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy & Terms",
  description: "FreshFruit privacy practices and Cash on Delivery order terms.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
          Privacy Policy &amp; Terms
        </h1>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          We collect only the name, email, phone number, and delivery address needed to verify your
          account via OTP and fulfill your Cash on Delivery fruit orders within our service radius.
        </p>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          We never sell customer data. Orders may be cancelled up until they are confirmed/packed.
        </p>
      </main>
      <Footer />
    </div>
  );
}
