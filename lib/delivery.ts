import { dbConnect } from "@/lib/db";
import DeliverySettings from "@/models/DeliverySettings";
import { haversineKm } from "@/lib/utils";

export async function getDeliverySettings() {
  await dbConnect();
  let settings = await DeliverySettings.findOne({ key: "default" }).lean();
  if (!settings) {
    settings = (
      await DeliverySettings.create({
        key: "default",
        serviceCity: process.env.SEED_CITY || "Valsad",
        store: {
          lat: Number(process.env.SEED_STORE_LAT || 20.5992),
          lng: Number(process.env.SEED_STORE_LNG || 72.9342),
          address: "Orchard Hub, Station Road, Valsad, Gujarat",
        },
        maxRadiusKm: Number(process.env.SEED_RADIUS_KM || 5),
        allowedPincodes: [],
        deliveryFee: Number(process.env.SEED_DELIVERY_FEE || 30),
        freeDeliveryAbove: Number(process.env.SEED_FREE_DELIVERY_ABOVE || 500),
        minOrderAmount: 99,
        slots: [
          { label: "Morning (8 AM – 11 AM)", startHour: 8, endHour: 11, isActive: true },
          { label: "Afternoon (12 PM – 3 PM)", startHour: 12, endHour: 15, isActive: true },
          { label: "Evening (5 PM – 8 PM)", startHour: 17, endHour: 20, isActive: true },
        ],
        isDeliveryOpen: true,
        closedMessage: "We are currently restocking fresh harvests. Back soon!",
        returnWindowHours: Number(process.env.SEED_RETURN_WINDOW_HOURS || 24),
      })
    ).toObject();
  }
  return settings;
}

export async function checkServiceability({
  city,
  pincode,
  lat,
  lng,
  subtotal = 0,
}: {
  city: string;
  pincode: string;
  lat: number;
  lng: number;
  subtotal?: number;
}) {
  const settings = await getDeliverySettings();

  if (!settings.isDeliveryOpen) {
    return {
      serviceable: false,
      reason: settings.closedMessage || "Delivery is currently closed.",
      settings,
    };
  }

  if (city.trim().toLowerCase() !== settings.serviceCity.trim().toLowerCase()) {
    return {
      serviceable: false,
      reason: `Sorry, we currently deliver only in ${settings.serviceCity}.`,
      settings,
    };
  }

  if (settings.allowedPincodes && settings.allowedPincodes.length > 0) {
    if (!settings.allowedPincodes.includes(pincode.trim())) {
      return {
        serviceable: false,
        reason: `Pincode ${pincode} is outside our serviceable zones in ${settings.serviceCity}.`,
        settings,
      };
    }
  }

  const distanceKm = haversineKm(settings.store.lat, settings.store.lng, lat, lng);
  if (distanceKm > settings.maxRadiusKm) {
    return {
      serviceable: false,
      distanceKm,
      reason: `Sorry, your location is ${distanceKm} km away. We deliver within ${settings.maxRadiusKm} km of ${settings.serviceCity}.`,
      settings,
    };
  }

  if (subtotal > 0 && subtotal < settings.minOrderAmount) {
    return {
      serviceable: false,
      distanceKm,
      reason: `Minimum order amount is ₹${settings.minOrderAmount}.`,
      settings,
    };
  }

  const deliveryFee =
    subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryFee;

  return {
    serviceable: true,
    distanceKm,
    deliveryFee,
    settings,
  };
}
