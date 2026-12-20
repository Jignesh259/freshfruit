import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_PREAUTH_COOKIE,
  isEmailAdminAllowed,
  verifyAdminPreAuthToken,
  verifyOrigin,
} from "@/lib/auth";
import { createOtp } from "@/lib/otp";
import { getClientIp } from "@/lib/utils";

export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const preToken = req.cookies.get(ADMIN_PREAUTH_COOKIE)?.value;
  if (!preToken) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }
  const preAuth = await verifyAdminPreAuthToken(preToken);
  if (!preAuth || !isEmailAdminAllowed(preAuth.email)) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const res = await createOtp({
    email: preAuth.email,
    purpose: "admin_login",
    userId: preAuth.sub,
    ip: getClientIp(req.headers),
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 429 });
  }
  return NextResponse.json({ ok: true, message: "New verification code sent." });
}
