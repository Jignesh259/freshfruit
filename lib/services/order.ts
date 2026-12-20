import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import Cart from "@/models/Cart";
import Product from "@/models/Product";
import Coupon from "@/models/Coupon";
import Order from "@/models/Order";
import Address from "@/models/Address";
import InventoryTransaction from "@/models/InventoryTransaction";
import { checkServiceability } from "@/lib/delivery";

export async function placeCodOrder({
  userId,
  guestId,
  addressId,
  shippingAddressInput,
  deliverySlot,
  couponCode,
  notes,
  idempotencyKey,
}: {
  userId: string;
  guestId?: string;
  addressId?: string;
  shippingAddressInput?: {
    fullName: string;
    phone: string;
    line1: string;
    area: string;
    landmark?: string;
    city: string;
    pincode: string;
    location: { lat: number; lng: number };
  };
  deliverySlot: { date: string; label: string };
  couponCode?: string;
  notes?: string;
  idempotencyKey: string;
}) {
  await dbConnect();

  // 1. Idempotency check (double-click protection)
  const existing = await Order.findOne({ idempotencyKey }).lean();
  if (existing) {
    return { ok: true as const, order: existing, deduplicated: true };
  }

  // 2. Resolve shipping address
  let shippingAddress = shippingAddressInput;
  if (addressId) {
    const addr = await Address.findOne({ _id: addressId, user: userId }).lean();
    if (!addr) return { ok: false as const, error: "Selected address not found.", status: 404 };
    shippingAddress = {
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      area: addr.area,
      landmark: addr.landmark,
      city: addr.city,
      pincode: addr.pincode,
      location: addr.location,
    };
  }
  if (!shippingAddress) {
    return { ok: false as const, error: "Shipping address is required.", status: 400 };
  }

  // 3. Load cart & compute server-side pricing
  const cart = guestId
    ? await Cart.findOne({ $or: [{ user: userId }, { guestId }] }).lean()
    : await Cart.findOne({ user: userId }).lean();
  if (!cart || !cart.items || cart.items.length === 0) {
    return { ok: false as const, error: "Your cart is empty.", status: 400 };
  }

  const orderItems: Array<{
    product: unknown;
    variantId: unknown;
    name: string;
    image?: string;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }> = [];

  let subtotal = 0;

  for (const item of cart.items) {
    const prod = await Product.findById(item.product).lean();
    if (!prod || !prod.isActive) {
      return { ok: false as const, error: "One or more items in your cart are unavailable.", status: 400 };
    }
    const variant = prod.variants.find((v: { _id: unknown }) => String(v._id) === String(item.variantId));
    if (!variant) {
      return { ok: false as const, error: `Selected pack for ${prod.name} is unavailable.`, status: 400 };
    }
    if (variant.stock < item.quantity) {
      return {
        ok: false as const,
        error: `Only ${variant.stock} left for ${prod.name} (${variant.label}).`,
        status: 400,
      };
    }

    const unitPrice =
      variant.discountPrice !== undefined && variant.discountPrice !== null && variant.discountPrice < variant.price
        ? variant.discountPrice
        : variant.price;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    orderItems.push({
      product: prod._id,
      variantId: variant._id,
      name: prod.name,
      image: prod.images?.[0]?.url,
      variantLabel: variant.label,
      unitPrice,
      quantity: item.quantity,
      lineTotal,
    });
  }

  // 4. Server-side delivery serviceability & fee calculation
  const serviceCheck = await checkServiceability({
    city: shippingAddress.city,
    pincode: shippingAddress.pincode,
    lat: shippingAddress.location.lat,
    lng: shippingAddress.location.lng,
    subtotal,
  });

  if (!serviceCheck.serviceable) {
    return { ok: false as const, error: serviceCheck.reason || "Location not serviceable.", status: 400 };
  }

  // Validate delivery slot
  const validSlot = serviceCheck.settings.slots.find(
    (s: { label: string; isActive: boolean }) => s.label === deliverySlot.label && s.isActive
  );
  if (!validSlot) {
    return { ok: false as const, error: "Selected delivery slot is not available.", status: 400 };
  }

  // 5. Coupon validation
  let discount = 0;
  let appliedCoupon: string | undefined;
  const codeToUse = (couponCode || cart.couponCode || "").trim().toUpperCase();
  if (codeToUse) {
    const coupon = await Coupon.findOne({ code: codeToUse, isActive: true });
    const now = new Date();
    if (
      coupon &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.expiresAt || coupon.expiresAt >= now) &&
      (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
      subtotal >= (coupon.minOrderAmount || 0)
    ) {
      const userUsage = coupon.usedBy?.find((u: { user: unknown; count: number }) => String(u.user) === userId);
      if (!userUsage || userUsage.count < (coupon.perUserLimit || 1)) {
        if (coupon.type === "percent") {
          discount = Math.round((subtotal * coupon.value) / 100);
          if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
        } else {
          discount = Math.min(subtotal, coupon.value);
        }
        appliedCoupon = coupon.code;
      }
    }
  }

  const deliveryFee = serviceCheck.deliveryFee ?? 0;
  const totalAmount = Math.max(0, subtotal - discount + deliveryFee);

  // 6. Atomic stock decrement with rollback on failure
  const decremented: Array<{ product: unknown; variantId: unknown; quantity: number; stockAfter: number }> = [];
  for (const oi of orderItems) {
    const res = await Product.findOneAndUpdate(
      {
        _id: oi.product,
        "variants._id": oi.variantId,
        "variants.stock": { $gte: oi.quantity },
      },
      {
        $inc: {
          "variants.$.stock": -oi.quantity,
          soldCount: oi.quantity,
        },
      },
      { new: true }
    );

    if (!res) {
      // Rollback any previously decremented items
      for (const d of decremented) {
        await Product.updateOne(
          { _id: d.product, "variants._id": d.variantId },
          { $inc: { "variants.$.stock": d.quantity, soldCount: -d.quantity } }
        );
      }
      return {
        ok: false as const,
        error: `Insufficient stock for ${oi.name} (${oi.variantLabel}). Please update your cart.`,
        status: 409,
      };
    }

    const updatedVar = res.variants.find((v: { _id: unknown }) => String(v._id) === String(oi.variantId));
    decremented.push({
      product: oi.product,
      variantId: oi.variantId,
      quantity: oi.quantity,
      stockAfter: updatedVar ? updatedVar.stock : 0,
    });
  }

  // 7. Create Order
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  const orderNumber = `FF-${datePart}-${randPart}`;

  const order = await Order.create({
    orderNumber,
    user: userId,
    items: orderItems,
    shippingAddress,
    distanceKm: serviceCheck.distanceKm,
    deliverySlot: { date: new Date(deliverySlot.date), label: deliverySlot.label },
    subtotal,
    discount,
    couponCode: appliedCoupon,
    deliveryFee,
    totalAmount,
    paymentMethod: "COD",
    paymentStatus: "pending",
    status: "pending",
    statusHistory: [{ status: "pending", note: "Order placed (Cash on Delivery)", by: userId }],
    notes,
    idempotencyKey,
  });

  // 8. Inventory audit log + coupon usage + clear cart
  await InventoryTransaction.insertMany(
    decremented.map((d) => ({
      product: d.product,
      variantId: d.variantId,
      type: "sale",
      change: -d.quantity,
      stockAfter: d.stockAfter,
      reference: order._id,
      note: `Order ${orderNumber}`,
      by: userId,
    }))
  );

  if (appliedCoupon) {
    const couponDoc = await Coupon.findOne({ code: appliedCoupon });
    if (couponDoc) {
      couponDoc.usedCount += 1;
      const existingUser = couponDoc.usedBy.find((u: { user: unknown }) => String(u.user) === userId);
      if (existingUser) existingUser.count += 1;
      else couponDoc.usedBy.push({ user: userId, count: 1 });
      await couponDoc.save();
    }
  }

  await Cart.updateOne(
    guestId ? { $or: [{ user: userId }, { guestId }] } : { user: userId },
    { $set: { items: [], couponCode: null } }
  );

  return { ok: true as const, order: order.toObject(), deduplicated: false };
}

export async function restoreOrderStock(orderId: string, actorId: string, note: string) {
  await dbConnect();
  const order = await Order.findById(orderId);
  if (!order) return;

  for (const item of order.items) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.product, "variants._id": item.variantId },
      { $inc: { "variants.$.stock": item.quantity, soldCount: -item.quantity } },
      { new: true }
    );
    const v = updated?.variants.find((x: { _id: unknown }) => String(x._id) === String(item.variantId));
    await InventoryTransaction.create({
      product: item.product,
      variantId: item.variantId,
      type: "cancel_restore",
      change: item.quantity,
      stockAfter: v ? v.stock : 0,
      reference: order._id,
      note,
      by: actorId,
    });
  }
}
