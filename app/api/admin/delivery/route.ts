import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import DeliverySettings from "@/models/DeliverySettings";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { getDeliverySettings } from "@/lib/delivery";
import { deliverySettingsSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const settings = await getDeliverySettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = deliverySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid delivery settings" },
      { status: 400 }
    );
  }

  await dbConnect();
  const settings = await DeliverySettings.findOneAndUpdate(
    { key: "default" },
    { $set: parsed.data },
    { upsert: true, new: true }
  );

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "settings.delivery.update",
    entity: "DeliverySettings",
    entityId: String(settings._id),
    meta: {
      serviceCity: parsed.data.serviceCity,
      maxRadiusKm: parsed.data.maxRadiusKm,
      deliveryFee: parsed.data.deliveryFee,
      isDeliveryOpen: parsed.data.isDeliveryOpen,
    },
    req,
  });

  return NextResponse.json({ ok: true, settings });
}
