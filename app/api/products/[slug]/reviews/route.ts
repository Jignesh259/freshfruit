import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import Review from "@/models/Review";
import { getCustomerFromCookies } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getCustomerFromCookies();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to leave a review." }, { status: 401 });
    }

    const { slug } = await context.params;
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    await dbConnect();
    const product = await Product.findOne({ slug, isActive: true });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const purchased = await Order.exists({
      user: user._id,
      status: "delivered",
      "items.product": product._id,
    });

    const review = await Review.findOneAndUpdate(
      { product: product._id, user: user._id },
      {
        $set: {
          rating: parsed.data.rating,
          comment: parsed.data.comment,
          isVerifiedPurchase: Boolean(purchased),
        },
      },
      { upsert: true, new: true }
    );

    const stats = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      product.ratingAvg = Math.round(stats[0].avg * 10) / 10;
      product.ratingCount = stats[0].count;
      await product.save();
    }

    return NextResponse.json({ ok: true, review });
  } catch (err) {
    console.error("[POST review]", err);
    return NextResponse.json({ error: "Could not submit review" }, { status: 500 });
  }
}
