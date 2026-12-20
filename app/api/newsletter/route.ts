import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Newsletter from "@/models/Newsletter";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    await dbConnect();
    await Newsletter.findOneAndUpdate(
      { email: email.toLowerCase().trim() },
      { $set: { email: email.toLowerCase().trim(), isSubscribed: true } },
      { upsert: true }
    );
    return NextResponse.json({ ok: true, message: "Welcome to the FreshFruit harvest club!" });
  } catch (err) {
    console.error("[POST /api/newsletter]", err);
    return NextResponse.json({ error: "Subscription failed" }, { status: 500 });
  }
}
