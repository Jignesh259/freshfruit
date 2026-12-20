import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await dbConnect();
  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c: { _id: unknown; count: number }) => [String(c._id), c.count]));
  return NextResponse.json({
    categories: categories.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 })),
  });
}

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category" },
      { status: 400 }
    );
  }

  await dbConnect();
  const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);
  const exists = await Category.findOne({ $or: [{ slug }, { name: parsed.data.name }] });
  if (exists) {
    return NextResponse.json({ error: "Category name or slug already exists." }, { status: 409 });
  }

  const category = await Category.create({
    name: parsed.data.name,
    slug,
    description: parsed.data.description,
    image: parsed.data.imageUrl ? { url: parsed.data.imageUrl } : undefined,
    unitType: parsed.data.unitType,
    sortOrder: parsed.data.sortOrder,
    isActive: parsed.data.isActive,
  });

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "category.create",
    entity: "Category",
    entityId: String(category._id),
    meta: { name: category.name },
    req,
  });

  return NextResponse.json({ ok: true, category }, { status: 201 });
}
