import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin, ShieldCheck, Truck, Sparkles, Star } from "lucide-react";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductCard, ProductCardData } from "@/components/store/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BlurText,
  CountUp,
  Magnet,
  ScrollVelocity,
  SplitText,
  SpotlightCard,
  TiltedCard,
} from "@/components/motion/ReactBits";

export const revalidate = 60;

async function getHomeData() {
  try {
    await dbConnect();
    const [settings, categories, bestSellers, seasonal] = await Promise.all([
      getDeliverySettings(),
      Category.find({ isActive: true }).sort({ sortOrder: 1 }).limit(6).lean(),
      Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(8).lean(),
      Product.find({ isActive: true, isSeasonal: true }).sort({ createdAt: -1 }).limit(4).lean(),
    ]);
    return {
      settings: JSON.parse(JSON.stringify(settings)),
      categories: JSON.parse(JSON.stringify(categories)),
      bestSellers: JSON.parse(JSON.stringify(bestSellers)) as ProductCardData[],
      seasonal: JSON.parse(JSON.stringify(seasonal)) as ProductCardData[],
    };
  } catch {
    return {
      settings: { serviceCity: "Valsad", maxRadiusKm: 5, deliveryFee: 30, freeDeliveryAbove: 500 },
      categories: [],
      bestSellers: [],
      seasonal: [],
    };
  }
}

export default async function HomePage() {
  const { settings, categories, bestSellers, seasonal } = await getHomeData();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const grocerySchema = {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: "FreshFruit",
    url: site,
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      addressLocality: settings.serviceCity,
      addressRegion: "Gujarat",
      addressCountry: "IN",
    },
    areaServed: {
      "@type": "GeoCircle",
      geoMidpoint: {
        "@type": "GeoCoordinates",
        latitude: settings.store?.lat || 20.5992,
        longitude: settings.store?.lng || 72.9342,
      },
      geoRadius: (settings.maxRadiusKm || 5) * 1000,
    },
    paymentAccepted: "Cash on Delivery",
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "FreshFruit",
    url: site,
    potentialAction: {
      "@type": "SearchAction",
      target: `${site}/shop?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={grocerySchema} />
      <JsonLd data={websiteSchema} />
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />

      <main className="flex-1">
        {/* MotionSites-inspired Full-Bleed Orchard Hero */}
        <section className="relative overflow-hidden bg-[#17281E] text-[#F8F8F0]">
          <div className="absolute inset-0 opacity-35">
            <Image
              src="https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1800&q=80"
              alt="Fresh orchard fruits"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#17281E] via-[#17281E]/85 to-transparent" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-24 lg:py-32 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#FFB020]">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Delivering fresh in {settings.serviceCity} within {settings.maxRadiusKm} km · Cash on Delivery
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
                <SplitText text="Orchard-Fresh Harvest, Delivered Today." />
              </h1>

              <BlurText
                text="Hand-picked seasonal mangoes, chilled berries, and farm-direct fruits packed at dawn and delivered to your doorstep. Pay easily with Cash on Delivery."
                className="text-base sm:text-lg text-white/80 max-w-xl leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Magnet>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#FFB020] px-7 py-3.5 text-sm font-bold text-[#17281E] hover:bg-[#f4a514] transition-colors shadow-lg"
                  >
                    <span>Order Fresh Today</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Magnet>

                <Link
                  href="/shop?seasonal=true"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#FFB020]" />
                  <span>Explore Seasonal</span>
                </Link>
              </div>

              <div className="pt-4 flex flex-wrap gap-6 text-xs text-white/75">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#4C9A5F]" /> 100% Carbide-Free
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#FFB020]" /> Free delivery above ₹{settings.freeDeliveryAbove}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 hidden lg:block">
              <div className="relative aspect-square rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1000&q=80"
                  alt="Alphonso Mangoes"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[#17281E]/85 backdrop-blur-md p-4 border border-white/10">
                  <div className="text-xs uppercase tracking-wider text-[#FFB020] font-semibold">
                    Today&apos;s Star Harvest
                  </div>
                  <div className="font-display text-lg font-semibold mt-0.5">
                    Valsad Alphonso &amp; Gir Kesar
                  </div>
                  <div className="text-xs text-white/70 mt-1">
                    Hay-ripened naturally · Morning &amp; Evening slots
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ScrollVelocity Marquee */}
        <div className="bg-[#245C3A] text-[#F8F8F0] py-3.5 border-y border-white/10 text-xs sm:text-sm font-medium tracking-wide">
          <ScrollVelocity
            items={[
              "Valsad Alphonso Mangoes",
              "Carbide-Free Natural Ripening",
              "Mahabaleshwar Strawberries",
              "Cash on Delivery Available",
              "24-Hour Freshness Return Guarantee",
              "Morning & Evening Delivery Slots",
            ]}
          />
        </div>

        {/* Categories Grid with TiltedCard + SpotlightCard */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#4C9A5F]">
                Curated Aisles
              </span>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#17281E] mt-1">
                Shop by Orchard Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#245C3A] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat: { _id: string; name: string; slug: string; image?: { url: string } }) => (
              <TiltedCard key={cat._id}>
                <Link href={`/shop?category=${cat.slug}`}>
                  <SpotlightCard className="rounded-2xl bg-white border border-[#245C3A]/10 p-3 shadow-xs hover:shadow-lg transition-shadow h-full">
                    <div className="relative aspect-square rounded-xl overflow-hidden bg-[#F8F8F0] mb-3">
                      {cat.image?.url && (
                        <Image
                          src={cat.image.url}
                          alt={cat.name}
                          fill
                          sizes="(max-width: 768px) 50vw, 16vw"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="font-display text-sm font-semibold text-[#17281E] text-center">
                      {cat.name}
                    </div>
                  </SpotlightCard>
                </Link>
              </TiltedCard>
            ))}
          </div>
        </section>

        {/* Best Sellers */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#D6336C]">
                Most Loved
              </span>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#17281E] mt-1">
                Best Selling Fruits
              </h2>
            </div>
            <Link
              href="/shop"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#245C3A] hover:underline inline-flex items-center gap-1"
            >
              See all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>

        {/* Orchard Storytelling & CountUp Stats */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-3xl bg-[#245C3A] text-[#F8F8F0] p-6 sm:p-12 lg:p-16 grid lg:grid-cols-2 gap-8 lg:gap-10 items-center shadow-xl">
            <div className="space-y-4">
              <span className="inline-block rounded-full bg-[#FFB020]/20 text-[#FFB020] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                Our Orchard Promise
              </span>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
                Picked at Sunrise. At Your Table by Dinner.
              </h2>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed">
                Every crate is inspected by hand before dispatch. Not happy with ripeness or quality? Raise a
                return request within {settings.returnWindowHours || 24} hours with a quick photo for an
                instant replacement or refund.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-center">
              <div className="rounded-2xl bg-white/10 p-4 sm:p-5 border border-white/10 min-w-0">
                <div className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#FFB020] whitespace-nowrap">
                  <CountUp to={4200} suffix="+" />
                </div>
                <div className="text-xs text-white/75 mt-1">Happy Families</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 sm:p-5 border border-white/10 min-w-0">
                <div className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#FFB020] whitespace-nowrap">
                  <CountUp to={settings.maxRadiusKm || 5} suffix=" km" />
                </div>
                <div className="text-xs text-white/75 mt-1">Express Radius</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 sm:p-5 border border-white/10 min-w-0">
                <div className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#FFB020] whitespace-nowrap">
                  <CountUp to={100} suffix="%" />
                </div>
                <div className="text-xs text-white/75 mt-1">Carbide-Free</div>
              </div>
            </div>
          </div>
        </section>

        {/* Seasonal Harvest */}
        {seasonal.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#FFB020]">
                  Limited Season
                </span>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#17281E] mt-1">
                  In Season Right Now
                </h2>
              </div>
              <Link
                href="/shop?seasonal=true"
                className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#245C3A] hover:underline inline-flex items-center gap-1"
              >
                Explore seasonal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {seasonal.map((prod) => (
                <ProductCard key={prod._id} product={prod} />
              ))}
            </div>
          </section>
        )}

        {/* Testimonials */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <h2 className="font-display text-3xl font-bold text-center text-[#17281E] mb-10">
            Loved Across {settings.serviceCity}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Meera Patel",
                area: "Tithal Road",
                quote:
                  "The Valsad Alphonso box smelled heavenly the moment we opened it. Zero chemical ripening!",
              },
              {
                name: "Rohan Desai",
                area: "Halar",
                quote:
                  "Evening slot arrived right at 5:30 PM. Cash on delivery and crisp packaging make it effortless.",
              },
              {
                name: "Sneha Mehta",
                area: "Abrama",
                quote:
                  "Had one bruised strawberry punnet once and their 24h return replacement was approved in an hour.",
              },
            ].map((t) => (
              <div
                key={t.name}
                className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 shadow-xs space-y-3"
              >
                <div className="flex gap-1 text-[#FFB020]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-[#17281E]/80 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <div className="text-xs font-semibold text-[#245C3A]">
                  {t.name} · <span className="text-[#17281E]/50">{t.area}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
