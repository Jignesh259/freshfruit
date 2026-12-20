import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import InventoryTransaction from "@/models/InventoryTransaction";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await dbConnect();
  const products = await Product.find().populate("category", "name slug").sort({ createdAt: -1 }).lean();
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid product" },
      { status: 400 }
    );
  }

  await dbConnect();
  const baseSlug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);
  const existing = await Product.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const product = await Product.create({
    ...parsed.data,
    slug,
  });

  await InventoryTransaction.insertMany(
    product.variants.map((v: { _id: unknown; stock: number }) => ({
      product: product._id,
      variantId: v._id,
      type: "purchase",
      change: v.stock,
      stockAfter: v.stock,
      note: "Initial stock",
      by: auth.user._id,
    }))
  );

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "product.create",
    entity: "Product",
    entityId: String(product._id),
    meta: { name: product.name },
    req,
  });

  return NextResponse.json({ ok: true, product }, { status: 201 });
}
