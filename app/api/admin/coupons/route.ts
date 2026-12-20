import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Coupon from "@/models/Coupon";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { couponSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await dbConnect();
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid coupon" }, { status: 400 });
  }

  await dbConnect();
  const exists = await Coupon.findOne({ code: parsed.data.code });
  if (exists) return NextResponse.json({ error: "Coupon code already exists." }, { status: 409 });

  const coupon = await Coupon.create({
    ...parsed.data,
    expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : undefined,
  });

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "coupon.create",
    entity: "Coupon",
    entityId: String(coupon._id),
    meta: { code: coupon.code },
    req,
  });

  return NextResponse.json({ ok: true, coupon }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await dbConnect();
  await Coupon.deleteOne({ _id: id });
  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "coupon.delete",
    entity: "Coupon",
    entityId: id,
    req,
  });
  return NextResponse.json({ ok: true });
}
