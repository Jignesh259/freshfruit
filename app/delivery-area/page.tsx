import type { Metadata } from "next";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export const metadata: Metadata = {
  title: "Delivery Area & Slots",
  description: "Check FreshFruit local delivery radius, fees, free delivery threshold, and time slots.",
  alternates: { canonical: "/delivery-area" },
};

export default async function DeliveryAreaPage() {
  let settings = {
    serviceCity: "Valsad",
    maxRadiusKm: 5,
    deliveryFee: 30,
    freeDeliveryAbove: 500,
    minOrderAmount: 99,
    slots: [{ label: "Morning (8 AM – 11 AM)" }, { label: "Evening (5 PM – 8 PM)" }],
  };
  try {
    settings = await getDeliverySettings();
  } catch {
    // fallback
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
          Delivery Area — {settings.serviceCity}
        </h1>
        <div className="rounded-3xl bg-white p-6 border border-[#245C3A]/10 space-y-3 text-sm text-[#17281E]/80">
          <p><strong>Service City:</strong> {settings.serviceCity}</p>
          <p><strong>Delivery Radius:</strong> Within {settings.maxRadiusKm} km of our orchard hub</p>
          <p><strong>Delivery Fee:</strong> ₹{settings.deliveryFee} (FREE above ₹{settings.freeDeliveryAbove})</p>
          <p><strong>Minimum Order:</strong> ₹{settings.minOrderAmount}</p>
          <p><strong>Payment Method:</strong> Cash on Delivery (COD)</p>
          <p><strong>Available Slots:</strong> {settings.slots.map((s) => s.label).join(", ")}</p>
        </div>
      </main>
      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
