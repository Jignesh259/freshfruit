import type { Metadata } from "next";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export const metadata: Metadata = {
  title: "About FreshFruit",
  description: "Learn how FreshFruit sources carbide-free seasonal fruits directly from local orchards.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">About FreshFruit</h1>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          FreshFruit is a neighborhood orchard-to-doorstep fruit shop dedicated to delivering naturally
          ripened, carbide-free seasonal mangoes, berries, citrus, dry fruits, and curated gift boxes.
        </p>
        <p className="text-base text-[#17281E]/80 leading-relaxed">
          Every morning we grade fresh harvests by hand and deliver within our local city radius using
          temperature-safe crates and simple Cash on Delivery.
        </p>
      </main>
      <Footer />
    </div>
  );
}
