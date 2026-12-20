import { NextRequest, NextResponse } from "next/server";
import { checkServiceability, getDeliverySettings } from "@/lib/delivery";

export async function GET() {
  try {
    const settings = await getDeliverySettings();
    return NextResponse.json({
      serviceCity: settings.serviceCity,
      store: { lat: settings.store.lat, lng: settings.store.lng, address: settings.store.address },
      maxRadiusKm: settings.maxRadiusKm,
      allowedPincodes: settings.allowedPincodes,
      deliveryFee: settings.deliveryFee,
      freeDeliveryAbove: settings.freeDeliveryAbove,
      minOrderAmount: settings.minOrderAmount,
      slots: settings.slots.filter((s: { isActive: boolean }) => s.isActive),
      isDeliveryOpen: settings.isDeliveryOpen,
      closedMessage: settings.closedMessage,
      returnWindowHours: settings.returnWindowHours,
    });
  } catch (err) {
    console.error("[GET /api/delivery/check]", err);
    return NextResponse.json({ error: "Could not load delivery settings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { city, pincode, lat, lng, subtotal = 0 } = await req.json();
    if (!city || !pincode || typeof lat !== "number" || typeof lng !== "number") {
      return NextResponse.json({ error: "City, pincode, and map coordinates are required." }, { status: 400 });
    }
    const result = await checkServiceability({ city, pincode, lat, lng, subtotal });
    return NextResponse.json({
      serviceable: result.serviceable,
      distanceKm: result.distanceKm,
      deliveryFee: result.deliveryFee,
      reason: result.reason,
      serviceCity: result.settings.serviceCity,
      maxRadiusKm: result.settings.maxRadiusKm,
    });
  } catch (err) {
    console.error("[POST /api/delivery/check]", err);
    return NextResponse.json({ error: "Failed to check serviceability" }, { status: 500 });
  }
}
