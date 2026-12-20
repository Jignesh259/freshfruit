import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Wishlist from "@/models/Wishlist";
import { getCustomerFromCookies } from "@/lib/auth";

export async function GET() {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ products: [] });
  await dbConnect();
  const wl = await Wishlist.findOne({ user: user._id })
    .populate("products", "name slug images variants ratingAvg isActive")
    .lean();
  return NextResponse.json({ products: wl?.products || [] });
}

export async function POST(req: NextRequest) {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const { productId } = await req.json();
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });

  await dbConnect();
  let wl = await Wishlist.findOne({ user: user._id });
  if (!wl) wl = await Wishlist.create({ user: user._id, products: [] });

  const idx = wl.products.findIndex((p: unknown) => String(p) === String(productId));
  let added = false;
  if (idx >= 0) {
    wl.products.splice(idx, 1);
  } else {
    wl.products.push(productId);
    added = true;
  }
  await wl.save();
  return NextResponse.json({ ok: true, added, count: wl.products.length });
}
