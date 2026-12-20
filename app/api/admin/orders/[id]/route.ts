import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Order, { ORDER_STATUS } from "@/models/Order";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { getDeliverySettings } from "@/lib/delivery";
import { restoreOrderStock } from "@/lib/services/order";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id } = await context.params;
  const { status, paymentStatus, note } = await req.json();

  await dbConnect();
  const order = await Order.findById(id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const prevStatus = order.status;

  if (status && ORDER_STATUS.includes(status)) {
    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Updated to ${status}`,
      by: auth.user._id,
    });

    if (status === "delivered" && !order.deliveredAt) {
      const settings = await getDeliverySettings();
      const now = new Date();
      order.deliveredAt = now;
      order.returnEligibleUntil = new Date(
        now.getTime() + (settings.returnWindowHours || 24) * 3600 * 1000
      );
      if (order.paymentStatus === "pending") order.paymentStatus = "collected";
    }

    if (status === "cancelled" && prevStatus !== "cancelled") {
      await restoreOrderStock(
        String(order._id),
        String(auth.user._id),
        note || `Admin cancelled ${order.orderNumber}`
      );
    }
  }

  if (paymentStatus && ["pending", "collected", "partially_refunded", "refunded"].includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "order.update",
    entity: "Order",
    entityId: id,
    meta: { orderNumber: order.orderNumber, from: prevStatus, to: order.status, paymentStatus: order.paymentStatus },
    req,
  });

  return NextResponse.json({ ok: true, order });
}
