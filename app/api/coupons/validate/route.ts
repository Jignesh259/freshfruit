import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Coupon from "@/models/Coupon";
import { getCustomerFromCookies } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal = 0 } = await req.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Enter a coupon code." }, { status: 400 });
    }

    await dbConnect();
    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), isActive: true }).lean();
    const now = new Date();

    if (
      !coupon ||
      (coupon.startsAt && coupon.startsAt > now) ||
      (coupon.expiresAt && coupon.expiresAt < now) ||
      (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
    ) {
      return NextResponse.json({ error: "Invalid or expired coupon code." }, { status: 400 });
    }

    if (subtotal < (coupon.minOrderAmount || 0)) {
      return NextResponse.json(
        { error: `Minimum order of ₹${coupon.minOrderAmount} required for ${coupon.code}.` },
        { status: 400 }
      );
    }

    const user = await getCustomerFromCookies();
    if (user) {
      const used = coupon.usedBy?.find((u: { user: unknown; count: number }) => String(u.user) === String(user._id));
      if (used && used.count >= (coupon.perUserLimit || 1)) {
        return NextResponse.json({ error: "You have already used this coupon." }, { status: 400 });
      }
    }

    let discount =
      coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : Math.min(subtotal, coupon.value);
    if (coupon.type === "percent" && coupon.maxDiscount) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    return NextResponse.json({
      ok: true,
      code: coupon.code,
      discount,
      description: coupon.description,
    });
  } catch (err) {
    console.error("[POST /api/coupons/validate]", err);
    return NextResponse.json({ error: "Could not validate coupon." }, { status: 500 });
  }
}
