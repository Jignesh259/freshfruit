import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Address from "@/models/Address";
import { getCustomerFromCookies } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCustomerFromCookies();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await dbConnect();
  await Address.deleteOne({ _id: id, user: user._id });
  return NextResponse.json({ ok: true });
}
