import { NextResponse } from "next/server";
import { CUSTOMER_COOKIE, getCustomerFromCookies } from "@/lib/auth";

export async function GET() {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
  });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(CUSTOMER_COOKIE);
  return res;
}
