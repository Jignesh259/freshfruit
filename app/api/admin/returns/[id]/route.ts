import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import ReturnRequest from "@/models/ReturnRequest";
import Order from "@/models/Order";
import Product from "@/models/Product";
import InventoryTransaction from "@/models/InventoryTransaction";
import User from "@/models/User";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id } = await context.params;
  const { status, adminNote, refund, restockProductIds = [] } = await req.json();

  await dbConnect();
  const ret = await ReturnRequest.findById(id);
  if (!ret) return NextResponse.json({ error: "Return request not found" }, { status: 404 });

  if (status) {
    ret.status = status;
    ret.statusHistory.push({ status, note: adminNote || `Status changed to ${status}`, by: auth.user._id });
  }
  if (adminNote !== undefined) ret.adminNote = adminNote;

  if (refund && typeof refund.amount === "number") {
    ret.refund = {
      amount: refund.amount,
      method: refund.method || "cash",
      reference: refund.reference || "",
      paidAt: new Date(),
    };
    await Order.updateOne({ _id: ret.order }, { $set: { paymentStatus: "refunded" } });
  }

  // Optional restock for good (non-spoiled) items
  if (Array.isArray(restockProductIds) && restockProductIds.length > 0 && status === "approved") {
    for (const item of ret.items) {
      if (restockProductIds.includes(String(item.product)) && !item.restock) {
        item.restock = true;
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, "variants._id": item.variantId },
          { $inc: { "variants.$.stock": item.quantity } },
          { new: true }
        );
        const v = updated?.variants.find((x: { _id: unknown }) => String(x._id) === String(item.variantId));
        await InventoryTransaction.create({
          product: item.product,
          variantId: item.variantId,
          type: "return",
          change: item.quantity,
          stockAfter: v ? v.stock : 0,
          reference: ret._id,
          note: `Return ${ret.returnNumber} restocked`,
          by: auth.user._id,
        });
      }
    }
  }

  await ret.save();

  const customer = await User.findById(ret.user).select("email name").lean();
  if (customer) {
    await sendEmail({
      to: customer.email,
      subject: `Return ${ret.returnNumber} Update: ${ret.status}`,
      html: `<p>Hi ${customer.name},</p><p>Your return request <strong>${ret.returnNumber}</strong> status is now <strong>${ret.status}</strong>.${adminNote ? `<br/>Note: ${adminNote}` : ""}</p>`,
    });
  }

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "return.update",
    entity: "ReturnRequest",
    entityId: id,
    meta: { returnNumber: ret.returnNumber, status: ret.status, refund: ret.refund },
    req,
  });

  return NextResponse.json({ ok: true, returnRequest: ret });
}
