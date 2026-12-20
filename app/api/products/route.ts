import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import Category from "@/models/Category";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const q = searchParams.get("q")?.trim();
    const seasonal = searchParams.get("seasonal");
    const featured = searchParams.get("featured");
    const sort = searchParams.get("sort") || "popular";
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 24)));
    const page = Math.max(1, Number(searchParams.get("page") || 1));

    const filter: Record<string, unknown> = { isActive: true };

    if (categorySlug && categorySlug !== "all") {
      const cat = await Category.findOne({ slug: categorySlug, isActive: true }).lean();
      if (cat) {
        filter.category = cat._id;
      } else {
        return NextResponse.json({ products: [], total: 0, page, pages: 0 });
      }
    }

    if (seasonal === "true") filter.isSeasonal = true;
    if (featured === "true") filter.isFeatured = true;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { origin: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    const sortObj: Record<string, 1 | -1> =
      sort === "newest"
        ? { createdAt: -1 }
        : sort === "rating"
        ? { ratingAvg: -1, soldCount: -1 }
        : { soldCount: -1, isFeatured: -1 };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug unitType")
        .sort(sortObj)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return NextResponse.json({
      products,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json({ products: [], total: 0, page: 1, pages: 0 });
  }
}
