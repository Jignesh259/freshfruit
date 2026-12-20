import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Order from "@/models/Order";
import ReturnRequest from "@/models/ReturnRequest";
import { getCustomerFromCookies } from "@/lib/auth";
import { restoreOrderStock } from "@/lib/services/order";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await dbConnect();
  const order = await Order.findOne({ _id: id, user: user._id }).lean();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const returns = await ReturnRequest.find({ order: order._id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ order, returns });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const { action, reason } = await req.json();

  if (action !== "cancel") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  await dbConnect();
  const order = await Order.findOne({ _id: id, user: user._id });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (!["pending", "confirmed"].includes(order.status)) {
    return NextResponse.json(
      { error: "Order cannot be cancelled after it has been packed." },
      { status: 400 }
    );
  }

  order.status = "cancelled";
  order.cancelledReason = reason || "Cancelled by customer";
  order.statusHistory.push({
    status: "cancelled",
    note: order.cancelledReason,
    by: user._id,
  });
  await order.save();

  await restoreOrderStock(String(order._id), String(user._id), `Customer cancelled ${order.orderNumber}`);

  return NextResponse.json({ ok: true, order });
}
