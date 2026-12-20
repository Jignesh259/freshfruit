import { NextRequest, NextResponse } from "next/server";
import AdminSession from "@/models/AdminSession";
import { ADMIN_SESSION_COOKIE, requireAdmin, verifyOrigin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const auth = await requireAdmin();
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  if (body?.allDevices) {
    await AdminSession.updateMany(
      { user: auth.user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  } else {
    await AdminSession.updateOne({ jti: auth.jti }, { $set: { revokedAt: new Date() } });
  }

  await logAudit({
    actor: String(auth.user._id),
    actorEmail: auth.user.email,
    action: "admin.logout",
    meta: { allDevices: Boolean(body?.allDevices) },
    req,
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_SESSION_COOKIE);
  return res;
}
