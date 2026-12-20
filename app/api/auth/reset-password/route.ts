import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { resetPasswordSchema } from "@/lib/validators";
import { verifyOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { email, code, newPassword } = parsed.data;
    const otpCheck = await verifyOtp({ email, purpose: "reset_password", code });
    if (!otpCheck.ok) {
      return NextResponse.json({ error: otpCheck.error }, { status: 400 });
    }

    await dbConnect();
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await User.updateOne({ email, role: "customer" }, { $set: { password: passwordHash } });

    return NextResponse.json({ ok: true, message: "Password updated. You can now sign in." });
  } catch (err) {
    console.error("[reset-password]", err);
    return NextResponse.json({ error: "Password reset failed." }, { status: 500 });
  }
}
