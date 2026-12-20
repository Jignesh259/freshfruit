import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import Review from "@/models/Review";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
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
    const p = await Product.findOne({ slug, isActive: true }).lean();
    if (!p) return { title: "Not found", robots: { index: false } };

    const v = p.variants?.[0];
    const price = v?.discountPrice && v.discountPrice < v.price ? v.discountPrice : v?.price || 0;
    const title = `${p.name} – ₹${price} | Buy Online in ${city}`;
    const description = `Buy fresh ${p.name} online in ${city} at ₹${price}. Cash on Delivery & same-day delivery. ${(p.description || "").slice(0, 95)}`;

    return {
      title,
      description,
      alternates: { canonical: `/fruit/${p.slug}` },
      openGraph: {
        type: "website",
        title,
        description,
        url: `/fruit/${p.slug}`,
        images: [{ url: `/fruit/${p.slug}/opengraph-image`, width: 1200, height: 630, alt: p.name }],
      },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch {
    return { title: "FreshFruit" };
  }
}

export default async function FruitDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await dbConnect();

  const [settings, product] = await Promise.all([
    getDeliverySettings(),
    Product.findOne({ slug, isActive: true }).populate("category", "name slug").lean(),
  ]);

  if (!product) notFound();

  const [reviews, related] = await Promise.all([
    Review.find({ product: product._id }).populate("user", "name").sort({ createdAt: -1 }).limit(20).lean(),
    Product.find({
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
      isActive: true,
    })
      .limit(4)
      .lean(),
  ]);

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const v = product.variants?.[0];
  const price = v?.discountPrice && v.discountPrice < v.price ? v.discountPrice : v?.price || 0;
  const inStock = product.variants?.some((item: { stock: number }) => item.stock > 0);

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: (product.images || []).map((i: { url: string }) => i.url),
    description: product.description,
    sku: v?.sku || product.slug,
    category: product.category?.name,
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAvg,
            reviewCount: product.ratingCount,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price,
      url: `${site}/fruit/${product.slug}`,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      availableAtOrFrom: {
        "@type": "Place",
        address: { "@type": "PostalAddress", addressLocality: settings.serviceCity },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 1,
      },
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${site}/shop` },
      ...(product.category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.category.name,
              item: `${site}/category/${product.category.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.category ? 4 : 3,
        name: product.name,
        item: `${site}/fruit/${product.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={productSchema} />
      <JsonLd data={breadcrumbSchema} />
      <Navbar serviceCity={settings.serviceCity} maxRadiusKm={settings.maxRadiusKm} />
      <main className="flex-1">
        <ProductDetailClient
          product={JSON.parse(JSON.stringify(product))}
          reviews={JSON.parse(JSON.stringify(reviews))}
          related={JSON.parse(JSON.stringify(related))}
        />
      </main>
      <Footer serviceCity={settings.serviceCity} />
    </div>
  );
}
