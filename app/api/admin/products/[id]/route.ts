import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import InventoryTransaction from "@/models/InventoryTransaction";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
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
  const parsed = productSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  await dbConnect();
  const prev = await Product.findById(id).lean();
  if (!prev) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const product = await Product.findByIdAndUpdate(id, { $set: parsed.data }, { new: true });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  if (parsed.data.variants) {
    for (const v of product.variants) {
      const oldVar = prev.variants.find((ov: { _id: unknown }) => String(ov._id) === String(v._id));
      const diff = v.stock - (oldVar ? oldVar.stock : 0);
      if (diff !== 0) {
        await InventoryTransaction.create({
          product: product._id,
          variantId: v._id,
          type: "adjustment",
          change: diff,
          stockAfter: v.stock,
          note: "Admin stock update",
          by: auth.user._id,
        });
      }
    }
  }

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "product.update",
    entity: "Product",
    entityId: id,
    meta: { name: product.name },
    req,
  });

  return NextResponse.json({ ok: true, product });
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
  await Product.updateOne({ _id: id }, { $set: { isActive: false } });
  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "product.disable",
    entity: "Product",
    entityId: id,
    req,
  });
  return NextResponse.json({ ok: true });
}
