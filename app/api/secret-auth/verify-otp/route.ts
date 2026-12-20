import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { adminVerifyOtpSchema } from "@/lib/validators";
import {
  ADMIN_PREAUTH_COOKIE,
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  isEmailAdminAllowed,
  verifyAdminPreAuthToken,
  verifyOrigin,
} from "@/lib/auth";
import { verifyOtp } from "@/lib/otp";
import { checkRateLimit, resetRateLimit } from "@/lib/rateLimit";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { getClientIp } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    if (!verifyOrigin(req)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const preToken = req.cookies.get(ADMIN_PREAUTH_COOKIE)?.value;
    if (!preToken) {
      return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
    }

    const preAuth = await verifyAdminPreAuthToken(preToken);
    if (!preAuth || !isEmailAdminAllowed(preAuth.email)) {
      return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
    }

    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit({
      key: `admin_otp:${ip}:${preAuth.email}`,
      maxAttempts: 5,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    if (!rl.allowed) {
      await logAudit({
        actor: preAuth.sub,
        actorEmail: preAuth.email,
        action: "admin.otp.locked",
        req,
      });
      await sendEmail({
        to: preAuth.email,
        subject: "FreshFruit Security Alert: Admin OTP Lockout",
        html: `<p>Multiple failed admin OTP attempts were detected from IP <strong>${ip}</strong>. Access is locked for 15 minutes.</p>`,
        text: `Multiple failed admin OTP attempts detected from IP ${ip}. Locked for 15 minutes.`,
      });
      return NextResponse.json({ error: "Too many wrong OTPs. Locked for 15 minutes." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = adminVerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid 6-digit code." }, { status: 400 });
    }

    const otpCheck = await verifyOtp({
      email: preAuth.email,
      purpose: "admin_login",
      code: parsed.data.code,
    });
    if (!otpCheck.ok) {
      await logAudit({
        actor: preAuth.sub,
        actorEmail: preAuth.email,
        action: "admin.otp.fail",
        meta: { attemptsLeft: otpCheck.attemptsLeft },
        req,
      });
      return NextResponse.json({ error: otpCheck.error }, { status: 401 });
    }

    await dbConnect();
    const user = await User.findById(preAuth.sub);
    if (!user || user.role !== "admin" || !user.isActive || !isEmailAdminAllowed(user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await resetRateLimit(`admin_otp:${ip}:${preAuth.email}`);
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    const session = await createAdminSession({
      userId: String(user._id),
      email: user.email,
      ip,
      userAgent: req.headers.get("user-agent") || "",
    });

    await logAudit({
      actor: String(user._id),
      actorEmail: user.email,
      action: "admin.login.success",
      req,
    });

    const res = NextResponse.json({ ok: true, redirectTo: "/admin" });
    res.cookies.delete(ADMIN_PREAUTH_COOKIE);
    res.cookies.set(ADMIN_SESSION_COOKIE, session.token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: session.maxAgeSeconds,
    });
    return res;
  } catch (err) {
    console.error("[admin verify-otp]", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
