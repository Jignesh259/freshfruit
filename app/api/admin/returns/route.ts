import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import ReturnRequest from "@/models/ReturnRequest";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;

  await dbConnect();
  const returns = await ReturnRequest.find(filter)
    .populate("order", "orderNumber totalAmount paymentStatus")
    .populate("user", "name email phone")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ returns });
}
