import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import AuditLog from "@/models/AuditLog";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await dbConnect();
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(150).lean();
  return NextResponse.json({ logs });
}
