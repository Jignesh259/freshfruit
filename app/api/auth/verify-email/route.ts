import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Cart from "@/models/Cart";
import { verifyEmailSchema } from "@/lib/validators";
import { verifyOtp } from "@/lib/otp";
import { CUSTOMER_COOKIE, signCustomerToken } from "@/lib/auth";

async function mergeGuestCart(userId: string, guestId?: string) {
  if (!guestId) return;
  const guestCart = await Cart.findOne({ guestId });
  if (!guestCart || guestCart.items.length === 0) return;

  let userCart = await Cart.findOne({ user: userId });
  if (!userCart) {
    userCart = await Cart.create({ user: userId, items: [] });
  }

  for (const item of guestCart.items) {
    const existing = userCart.items.find(
      (i: { product: unknown; variantId: unknown }) =>
        String(i.product) === String(item.product) && String(i.variantId) === String(item.variantId)
    );
    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + item.quantity);
    } else {
      userCart.items.push(item);
    }
  }
  await userCart.save();
  await Cart.deleteOne({ _id: guestCart._id });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification code." }, { status: 400 });
    }

    const { email, code } = parsed.data;
    const otpCheck = await verifyOtp({ email, purpose: "register", code });
    if (!otpCheck.ok) {
      return NextResponse.json({ error: otpCheck.error }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findOneAndUpdate(
      { email, role: "customer" },
      { $set: { isEmailVerified: true, lastLoginAt: new Date() } },
      { new: true }
    );
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const guestId = req.cookies.get("ff_guest")?.value;
    await mergeGuestCart(String(user._id), guestId);

    const token = await signCustomerToken({
      userId: String(user._id),
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.json({
      ok: true,
      user: { id: String(user._id), name: user.name, email: user.email },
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
    console.error("[verify-email]", err);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
