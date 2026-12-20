import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { forgotPasswordSchema } from "@/lib/validators";
import { createOtp } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email required." }, { status: 400 });
    }

    const { email } = parsed.data;
    const rl = await checkRateLimit({
      key: `forgot:${ip}:${email}`,
      maxAttempts: 5,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 });
    }

    await dbConnect();
    const user = await User.findOne({ email, role: "customer", isActive: true });
    if (user) {
      await createOtp({ email, purpose: "reset_password", userId: String(user._id), ip });
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a reset code has been sent.",
    });
  } catch (err) {
    console.error("[forgot-password]", err);
    return NextResponse.json({ error: "Request failed." }, { status: 500 });
  }
}
