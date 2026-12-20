import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Cart from "@/models/Cart";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit, resetRateLimit } from "@/lib/rateLimit";
import { createOtp } from "@/lib/otp";
import { CUSTOMER_COOKIE, signCustomerToken } from "@/lib/auth";
import { getClientIp } from "@/lib/utils";

const DUMMY_HASH = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8K7p0h3lQJm7U6kK1h3g3b9tW8fS2K";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const rl = await checkRateLimit({
      key: `cust_login:${ip}:${email}`,
      maxAttempts: 5,
      windowMinutes: 15,
      lockoutMinutes: 15,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429 }
      );
    }

    await dbConnect();
    const user = await User.findOne({ email }).select("+password");

    // Customer login must NEVER accept admin accounts
    if (!user || user.role !== "customer" || !user.isActive) {
      await bcrypt.compare(password, DUMMY_HASH);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (!user.isEmailVerified) {
      await createOtp({ email, purpose: "register", userId: String(user._id), ip });
      return NextResponse.json(
        {
          error: "Please verify your email first. We sent a new code.",
          needsVerification: true,
          email,
        },
        { status: 403 }
      );
    }

    await resetRateLimit(`cust_login:${ip}:${email}`);
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    // Merge guest cart
    const guestId = req.cookies.get("ff_guest")?.value;
    if (guestId) {
      const guestCart = await Cart.findOne({ guestId });
      if (guestCart && guestCart.items.length > 0) {
        let userCart = await Cart.findOne({ user: user._id });
        if (!userCart) userCart = await Cart.create({ user: user._id, items: [] });
        for (const item of guestCart.items) {
          const existing = userCart.items.find(
            (i: { product: unknown; variantId: unknown }) =>
              String(i.product) === String(item.product) && String(i.variantId) === String(item.variantId)
          );
          if (existing) existing.quantity = Math.min(50, existing.quantity + item.quantity);
          else userCart.items.push(item);
        }
        await userCart.save();
        await Cart.deleteOne({ _id: guestCart._id });
      }
    }

    const token = await signCustomerToken({
      userId: String(user._id),
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.json({
      ok: true,
      user: { id: String(user._id), name: user.name, email: user.email, phone: user.phone },
    });
    res.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 3600,
    });
    if (guestId) res.cookies.delete("ff_guest");
    return res;
  } catch (err) {
    console.error("[login]", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
