import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Order from "@/models/Order";
import ReturnRequest from "@/models/ReturnRequest";
import { getCustomerFromCookies } from "@/lib/auth";
import { returnRequestSchema } from "@/lib/validators";
import { getDeliverySettings } from "@/lib/delivery";
import { sendEmail } from "@/lib/email";

export async function GET() {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await dbConnect();
  const returns = await ReturnRequest.find({ user: user._id })
    .populate("order", "orderNumber totalAmount")
    .sort({ createdAt: -1 })
    .lean();
  return NextResponse.json({ returns });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCustomerFromCookies();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid return request" },
        { status: 400 }
      );
    }

    await dbConnect();
    const order = await Order.findOne({ _id: parsed.data.orderId, user: user._id }).lean();
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    if (order.status !== "delivered") {
      return NextResponse.json(
        { error: "Returns can only be requested for delivered orders." },
        { status: 400 }
      );
    }

    const settings = await getDeliverySettings();
    const windowHours = settings.returnWindowHours || 24;
    const deliveredAt = order.deliveredAt ? new Date(order.deliveredAt) : new Date(order.updatedAt);
    const eligibleUntil = order.returnEligibleUntil
      ? new Date(order.returnEligibleUntil)
      : new Date(deliveredAt.getTime() + windowHours * 3600 * 1000);

    if (new Date() > eligibleUntil) {
      return NextResponse.json(
        { error: `Return window (${windowHours}h after delivery) has expired.` },
        { status: 400 }
      );
    }

    const needsPhoto = parsed.data.items.some((i) => i.reason === "damaged" || i.reason === "rotten");
    if (needsPhoto && parsed.data.photos.length === 0) {
      return NextResponse.json(
        { error: "A photo is required for damaged or rotten fruit claims." },
        { status: 400 }
      );
    }

    const enrichedItems = parsed.data.items.map((item) => {
      const orderItem = order.items.find((oi: { product: unknown }) => String(oi.product) === item.product);
      return {
        ...item,
        name: orderItem?.name || "Fruit item",
      };
    });

    const returnNumber = `RT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const ret = await ReturnRequest.create({
      returnNumber,
      order: order._id,
      user: user._id,
      items: enrichedItems,
      note: parsed.data.note,
      photos: parsed.data.photos,
      resolution: parsed.data.resolution,
      status: "requested",
      statusHistory: [{ status: "requested", note: "Return request submitted by customer", by: user._id }],
    });

    await sendEmail({
      to: user.email,
      subject: `Return Request Received: ${returnNumber}`,
      html: `<p>Hi ${user.name},</p><p>We received your return request <strong>${returnNumber}</strong> for order <strong>${order.orderNumber}</strong>. Our team will review it shortly.</p>`,
    });

    return NextResponse.json({ ok: true, returnRequest: ret }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/returns]", err);
    return NextResponse.json({ error: "Could not submit return request" }, { status: 500 });
  }
}
