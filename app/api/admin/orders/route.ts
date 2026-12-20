import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();
  const sort = searchParams.get("sort") === "oldest" ? 1 : -1;

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  if (q) {
    filter.$or = [
      { orderNumber: { $regex: q, $options: "i" } },
      { "shippingAddress.fullName": { $regex: q, $options: "i" } },
      { "shippingAddress.phone": { $regex: q, $options: "i" } },
    ];
  }

  if (from || to) {
    const dateRange: Record<string, Date> = {};
    if (from) {
      const start = new Date(`${from}T00:00:00.000`);
      if (!Number.isNaN(start.getTime())) dateRange.$gte = start;
    }
    if (to) {
      const end = new Date(`${to}T23:59:59.999`);
      if (!Number.isNaN(end.getTime())) dateRange.$lte = end;
    }
    if (Object.keys(dateRange).length > 0) {
      filter.createdAt = dateRange;
    }
  }

  await dbConnect();
  const orders = await Order.find(filter)
    .populate("user", "name email phone")
    .sort({ createdAt: sort })
    .limit(100)
    .lean();

  return NextResponse.json({ orders });
}
