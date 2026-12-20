import Link from "next/link";
import { MapPin, Truck, ShieldCheck, Clock, MessageCircle } from "lucide-react";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductCard, ProductCardData } from "@/components/store/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";

export function formatCityName(raw: string) {
  return (raw || "Valsad")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export async function LocalCityLanding({ city }: { city: string }) {
  const cityName = formatCityName(city);

  let settings = {
    serviceCity: cityName,
    maxRadiusKm: 5,
    deliveryFee: 30,
    freeDeliveryAbove: 500,
    returnWindowHours: 24,
    slots: [{ label: "Morning (8 AM – 11 AM)" }, { label: "Evening (5 PM – 8 PM)" }],
  };
  let products: ProductCardData[] = [];

  try {
    await dbConnect();
    settings = await getDeliverySettings();
    products = JSON.parse(
      JSON.stringify(
        await Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(8).lean()
      )
    );
  } catch {
    // fallback
  }

  const faqs = [
    {
      q: `Is Cash on Delivery (COD) available for fruit delivery in ${cityName}?`,
      a: `Yes! All FreshFruit orders in ${cityName} support Cash on Delivery with zero online prepayment required.`,
    },
    {
      q: `How far do you deliver in ${cityName}?`,
      a: `We currently deliver within ${settings.maxRadiusKm} km of our ${settings.serviceCity} orchard hub. Orders above ₹${settings.freeDeliveryAbove} qualify for free delivery.`,
    },
    {
      q: `What if a fruit arrives bruised or overripe?`,
      a: `You can raise a return or replacement request from your Orders page within ${settings.returnWindowHours || 24} hours of delivery with a quick photo.`,
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={faqSchema} />
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        <section className="rounded-3xl bg-[#245C3A] text-[#F8F8F0] p-8 sm:p-12 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FFB020]">
            <MapPin className="w-3.5 h-3.5" />
            <span>
              {cityName} Local Fruit Delivery · {settings.maxRadiusKm} km radius
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
            Fresh Fruits Delivery in {cityName}
          </h1>
          <p className="text-white/80 max-w-2xl text-sm sm:text-base leading-relaxed">
            Looking for an online fruit shop in {cityName} that delivers genuinely fresh, carbide-free
            harvests? FreshFruit brings hand-graded seasonal mangoes, apples, citrus, berries, dry fruits,
            and orchard gift hampers straight to your doorstep in {cityName} with same-day morning and
            evening delivery slots and Cash on Delivery.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/shop"
              className="rounded-full bg-[#FFB020] px-6 py-3 text-sm font-bold text-[#17281E]"
            >
              Browse {cityName} Fruit Market
            </Link>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hi FreshFruit, I want to order fresh fruits in ${cityName}!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-6 py-3 text-sm font-semibold text-white hover:bg-white/25"
            >
              <MessageCircle className="w-4 h-4" /> Order on WhatsApp
            </a>
          </div>
        </section>

        <section className="grid sm:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 space-y-2">
            <Truck className="w-6 h-6 text-[#4C9A5F]" />
            <h2 className="font-display text-lg font-bold">Express {settings.maxRadiusKm} km Radius</h2>
            <p className="text-sm text-[#17281E]/70">
              Delivery fee ₹{settings.deliveryFee} (FREE on orders above ₹{settings.freeDeliveryAbove}).
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 space-y-2">
            <Clock className="w-6 h-6 text-[#FFB020]" />
            <h2 className="font-display text-lg font-bold">Flexible Delivery Slots</h2>
            <p className="text-sm text-[#17281E]/70">
              Choose {settings.slots?.map((s) => s.label).join(" or ")} at checkout.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 space-y-2">
            <ShieldCheck className="w-6 h-6 text-[#245C3A]" />
            <h2 className="font-display text-lg font-bold">{settings.returnWindowHours || 24}h Freshness Guarantee</h2>
            <p className="text-sm text-[#17281E]/70">
              Pay via Cash on Delivery and enjoy hassle-free photo-verified returns.
            </p>
          </div>
        </section>

        {products.length > 0 && (
          <section>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-6">
              Popular Fruits in {cityName}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}

        <section className="rounded-3xl bg-white p-8 border border-[#245C3A]/10 space-y-6">
          <h2 className="font-display text-2xl font-bold">
            Frequently Asked Questions ({cityName})
          </h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="border-b border-[#245C3A]/10 pb-4 last:border-0 last:pb-0">
                <h3 className="font-semibold text-base text-[#245C3A]">{f.q}</h3>
                <p className="text-sm text-[#17281E]/75 mt-1">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
