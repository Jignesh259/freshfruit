import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { registerSchema } from "@/lib/validators";
import { createOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit({
      key: `register:ip:${ip}`,
      maxAttempts: 10,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    await dbConnect();
    const { name, email, password, phone } = parsed.data;
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.isEmailVerified) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }
      // Update unverified user & resend OTP
      existing.name = name;
      existing.password = await bcrypt.hash(password, 12);
      if (phone) existing.phone = phone;
      await existing.save();

      const otpRes = await createOtp({
        email,
        purpose: "register",
        userId: String(existing._id),
        ip,
      });
      if (!otpRes.ok) {
        return NextResponse.json({ error: otpRes.error }, { status: 429 });
      }
      return NextResponse.json({
        ok: true,
        message: "Verification code sent to your email.",
        email,
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      password: passwordHash,
      phone: phone || undefined,
      role: "customer",
      isEmailVerified: false,
      isActive: true,
    });

    const otpRes = await createOtp({
      email,
      purpose: "register",
      userId: String(user._id),
      ip,
    });
    if (!otpRes.ok) {
      return NextResponse.json({ error: otpRes.error }, { status: 429 });
    }

    return NextResponse.json(
      { ok: true, message: "Verification code sent to your email.", email },
      { status: 201 }
    );
  } catch (err) {
    console.error("[register]", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
