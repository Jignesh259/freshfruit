import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  await dbConnect();
  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.slug) update.slug = slugify(parsed.data.slug);
  if (parsed.data.imageUrl !== undefined) {
    update.image = parsed.data.imageUrl ? { url: parsed.data.imageUrl } : null;
    delete update.imageUrl;
  }

  const category = await Category.findByIdAndUpdate(id, { $set: update }, { new: true });
  if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "category.update",
    entity: "Category",
    entityId: id,
    meta: update,
    req,
  });

  return NextResponse.json({ ok: true, category });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id } = await context.params;
  await dbConnect();
  const productCount = await Product.countDocuments({ category: id });
  if (productCount > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete category with ${productCount} linked products. Disable it or move products first.`,
      },
      { status: 409 }
    );
  }

  await Category.deleteOne({ _id: id });
  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "category.delete",
    entity: "Category",
    entityId: id,
    req,
  });

  return NextResponse.json({ ok: true });
}
