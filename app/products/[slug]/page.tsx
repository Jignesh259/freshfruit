import { notFound } from "next/navigation";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import Review from "@/models/Review";
import { getDeliverySettings } from "@/lib/delivery";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";

export const revalidate = 60;

export default async function ProductDetailPage({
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

  return (
    <div className="min-h-screen flex flex-col">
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
