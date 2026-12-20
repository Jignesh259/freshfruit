import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await dbConnect();
  const [customers, orderStats] = await Promise.all([
    User.find({ role: "customer" }).select("-password").sort({ createdAt: -1 }).limit(100).lean(),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
    ]),
  ]);

  const statMap = new Map(
    orderStats.map((s: { _id: unknown; orders: number; spent: number }) => [
      String(s._id),
      { orders: s.orders, spent: s.spent },
    ])
  );

  return NextResponse.json({
    customers: customers.map((c) => ({
      ...c,
      stats: statMap.get(String(c._id)) || { orders: 0, spent: 0 },
    })),
  });
}
