import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import Review from "@/models/Review";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await dbConnect();
    const product = await Product.findOne({ slug, isActive: true })
      .populate("category", "name slug unitType")
      .lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const [reviews, related] = await Promise.all([
      Review.find({ product: product._id })
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Product.find({
        category: product.category._id || product.category,
        _id: { $ne: product._id },
        isActive: true,
      })
        .limit(4)
        .lean(),
    ]);

    return NextResponse.json({ product, reviews, related });
  } catch (err) {
    console.error("[GET /api/products/[slug]]", err);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}
