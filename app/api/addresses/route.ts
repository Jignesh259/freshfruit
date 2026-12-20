import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Address from "@/models/Address";
import { getCustomerFromCookies } from "@/lib/auth";
import { addressSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await dbConnect();
  const addresses = await Address.find({ user: user._id }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCustomerFromCookies();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address" },
        { status: 400 }
      );
    }

    await dbConnect();
    if (parsed.data.isDefault) {
      await Address.updateMany({ user: user._id }, { $set: { isDefault: false } });
    }

    const address = await Address.create({ ...parsed.data, user: user._id });
    return NextResponse.json({ ok: true, address }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/addresses]", err);
    return NextResponse.json({ error: "Could not save address" }, { status: 500 });
  }
}
