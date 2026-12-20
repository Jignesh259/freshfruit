import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { adminLoginSchema } from "@/lib/validators";
import {
  ADMIN_PREAUTH_COOKIE,
  isEmailAdminAllowed,
  signAdminPreAuthToken,
  verifyOrigin,
} from "@/lib/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rateLimit";
import { createOtp } from "@/lib/otp";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/utils";

const DUMMY_HASH = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8K7p0h3lQJm7U6kK1h3g3b9tW8fS2K";

export async function POST(req: NextRequest) {
  try {
    if (!verifyOrigin(req)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json();
    const expectedSlug = process.env.ADMIN_LOGIN_SLUG;
    if (!expectedSlug || body?.slug !== expectedSlug) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ip = getClientIp(req.headers);
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const { email, password } = parsed.data;

    const ipLimit = await checkRateLimit({
      key: `admin_login:ip:${ip}`,
      maxAttempts: 5,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    const emailLimit = await checkRateLimit({
      key: `admin_login:email:${email}`,
      maxAttempts: 5,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    if (!ipLimit.allowed || !emailLimit.allowed) {
      await logAudit({
        actorEmail: email,
        action: "admin.login.locked",
        meta: { ip },
        req,
      });
      return NextResponse.json(
        { error: "Too many failed attempts. Locked for 15 minutes." },
        { status: 429 }
      );
    }

    await dbConnect();
    const user = await User.findOne({ email }).select("+password");

    const allowedEmail = isEmailAdminAllowed(email);
    if (!allowedEmail || !user || user.role !== "admin" || !user.isActive) {
      await bcrypt.compare(password, DUMMY_HASH);
      await logAudit({
        actorEmail: email,
        action: "admin.login.fail",
        meta: { reason: "unauthorized_or_missing" },
        req,
      });
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await logAudit({
        actor: String(user._id),
        actorEmail: email,
        action: "admin.login.fail",
        meta: { reason: "wrong_password" },
        req,
      });
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    await resetRateLimit(`admin_login:ip:${ip}`);
    await resetRateLimit(`admin_login:email:${email}`);

    const otpRes = await createOtp({
      email,
      purpose: "admin_login",
      userId: String(user._id),
      ip,
    });
    if (!otpRes.ok) {
      return NextResponse.json({ error: otpRes.error }, { status: 429 });
    }

    const preAuthToken = await signAdminPreAuthToken({
      userId: String(user._id),
      email,
      otpId: otpRes.otpId,
    });

    await logAudit({
      actor: String(user._id),
      actorEmail: email,
      action: "admin.login.step1_ok",
      req,
    });

    const res = NextResponse.json({ ok: true, step: "otp" });
    res.cookies.set(ADMIN_PREAUTH_COOKIE, preAuthToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 5 * 60,
    });
    return res;
  } catch (err) {
    console.error("[admin login]", err);
    return NextResponse.json({ error: "Authentication error" }, { status: 500 });
  }
}
