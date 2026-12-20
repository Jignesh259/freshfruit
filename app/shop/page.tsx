import Link from "next/link";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductCard, ProductCardData } from "@/components/store/ProductCard";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; seasonal?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const activeCat = sp.category || "all";
  const q = sp.q?.trim() || "";
  const seasonal = sp.seasonal === "true";
  const sort = sp.sort || "popular";

  let settings = { serviceCity: "Valsad", maxRadiusKm: 5 };
  let categories: Array<{ _id: string; name: string; slug: string }> = [];
  let products: ProductCardData[] = [];

  try {
    await dbConnect();
    settings = await getDeliverySettings();
    categories = JSON.parse(
      JSON.stringify(await Category.find({ isActive: true }).sort({ sortOrder: 1 }).lean())
    );

    const filter: Record<string, unknown> = { isActive: true };
    if (activeCat !== "all") {
      const cat = categories.find((c) => c.slug === activeCat);
      if (cat) filter.category = cat._id;
    }
    if (seasonal) filter.isSeasonal = true;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { origin: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    const sortObj: Record<string, 1 | -1> =
      sort === "newest" ? { createdAt: -1 } : sort === "rating" ? { ratingAvg: -1 } : { soldCount: -1 };

    products = JSON.parse(JSON.stringify(await Product.find(filter).sort(sortObj).limit(48).lean()));
  } catch {
    // graceful fallback
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
              {seasonal ? "Seasonal Harvest" : q ? `Results for "${q}"` : "Fresh Fruit Market"}
            </h1>
            <p className="text-sm text-[#17281E]/65 mt-1">
              {products.length} orchard-fresh selections available for Cash on Delivery
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <Link
            href="/shop"
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              activeCat === "all" && !seasonal
                ? "bg-[#245C3A] text-white"
                : "bg-white border border-[#245C3A]/15 text-[#17281E] hover:bg-[#245C3A]/10"
            }`}
          >
            All Fruits
          </Link>
          <Link
            href="/shop?seasonal=true"
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              seasonal
                ? "bg-[#FFB020] text-[#17281E]"
                : "bg-white border border-[#245C3A]/15 text-[#17281E] hover:bg-[#FFB020]/20"
            }`}
          >
            Seasonal Only
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/shop?category=${cat.slug}`}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeCat === cat.slug
                  ? "bg-[#245C3A] text-white"
                  : "bg-white border border-[#245C3A]/15 text-[#17281E] hover:bg-[#245C3A]/10"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {products.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#245C3A]/10 p-16 text-center">
            <p className="font-display text-xl font-semibold text-[#17281E]">No fruits found</p>
            <p className="text-sm text-[#17281E]/60 mt-1">
              Try clearing your filters or browsing all orchard categories.
            </p>
            <Link
              href="/shop"
              className="inline-block mt-5 rounded-full bg-[#245C3A] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </main>

      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
