import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Order from "@/models/Order";
import { getCustomerFromCookies } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { placeCodOrder } from "@/lib/services/order";
import { sendEmail } from "@/lib/email";

export async function GET() {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await dbConnect();
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCustomerFromCookies();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to place an order." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout data" },
        { status: 400 }
      );
    }

    const result = await placeCodOrder({
      userId: String(user._id),
      addressId: parsed.data.addressId,
      shippingAddressInput: parsed.data.shippingAddress,
      deliverySlot: parsed.data.deliverySlot,
      couponCode: parsed.data.couponCode,
      notes: parsed.data.notes,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    if (!result.deduplicated) {
      await sendEmail({
        to: user.email,
        subject: `Order Confirmed: ${result.order.orderNumber}`,
        html: `<p>Hi ${user.name},</p><p>Your Cash on Delivery order <strong>${result.order.orderNumber}</strong> for <strong>₹${result.order.totalAmount}</strong> has been received! Delivery slot: ${result.order.deliverySlot?.label}.</p>`,
        text: `Order ${result.order.orderNumber} confirmed for ₹${result.order.totalAmount} (COD).`,
      });
    }

    return NextResponse.json({ ok: true, order: result.order }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Order placement failed." }, { status: 500 });
  }
}
