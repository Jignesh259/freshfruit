import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/services/analytics";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = await getAdminAnalytics();
  return NextResponse.json(data);
}
