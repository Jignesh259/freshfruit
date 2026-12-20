import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductCard, ProductCardData } from "@/components/store/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const city = process.env.SEED_CITY || "Valsad";
  try {
    await dbConnect();
    const cat = await Category.findOne({ slug, isActive: true }).lean();
    if (!cat) return { title: "Category not found", robots: { index: false } };
    const title = `${cat.name} Online in ${city} | FreshFruit`;
    const description =
      cat.description || `Order fresh ${cat.name} online in ${city} with Cash on Delivery.`;
    return {
      title,
      description,
      alternates: { canonical: `/category/${cat.slug}` },
      openGraph: { title, description, url: `/category/${cat.slug}` },
    };
  } catch {
    return { title: "FreshFruit Categories" };
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await dbConnect();
  const [settings, category] = await Promise.all([
    getDeliverySettings(),
    Category.findOne({ slug, isActive: true }).lean(),
  ]);

  if (!category) notFound();

  const products = JSON.parse(
    JSON.stringify(
      await Product.find({ category: category._id, isActive: true })
        .sort({ soldCount: -1 })
        .limit(48)
        .lean()
    )
  ) as ProductCardData[];

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${site}/shop` },
      {
        "@type": "ListItem",
        position: 3,
        name: category.name,
        item: `${site}/category/${category.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={breadcrumbSchema} />
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-xs text-[#17281E]/60 mb-4 flex items-center gap-2">
          <Link href="/" className="hover:text-[#245C3A]">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#245C3A]">
            Shop
          </Link>
          <span>/</span>
          <span>{category.name}</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
          {category.name}
        </h1>
        {category.description && (
          <p className="text-sm text-[#17281E]/70 mt-2 max-w-2xl">{category.description}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      </main>
      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
