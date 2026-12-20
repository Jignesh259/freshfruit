import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Cart from "@/models/Cart";
import Product from "@/models/Product";
import { getCustomerFromCookies } from "@/lib/auth";

async function resolveCart(req: NextRequest, createGuestIfMissing = false) {
  await dbConnect();
  const user = await getCustomerFromCookies();
  if (user) {
    let cart = await Cart.findOne({ user: user._id });
    if (!cart) cart = await Cart.create({ user: user._id, items: [] });
    return { cart, newGuestId: null as string | null };
  }

  let guestId = req.cookies.get("ff_guest")?.value || null;
  let newGuestId: string | null = null;
  if (!guestId && createGuestIfMissing) {
    guestId = crypto.randomUUID();
    newGuestId = guestId;
  }

  if (!guestId) return { cart: null, newGuestId: null };
  let cart = await Cart.findOne({ guestId });
  if (!cart && createGuestIfMissing) {
    cart = await Cart.create({
      guestId,
      items: [],
      expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
    });
  }
  return { cart, newGuestId };
}

async function hydrateCart(cart: { items: Array<{ product: unknown; variantId: unknown; quantity: number }>; couponCode?: string } | null) {
  if (!cart || cart.items.length === 0) {
    return { items: [], subtotal: 0, itemCount: 0, couponCode: cart?.couponCode || null };
  }

  const productIds = cart.items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const hydrated = [];
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cart.items) {
    const prod = prodMap.get(String(item.product));
    if (!prod) continue;
    const variant = prod.variants.find((v: { _id: unknown }) => String(v._id) === String(item.variantId));
    if (!variant) continue;

    const unitPrice =
      variant.discountPrice !== undefined && variant.discountPrice !== null && variant.discountPrice < variant.price
        ? variant.discountPrice
        : variant.price;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    itemCount += item.quantity;

    hydrated.push({
      productId: String(prod._id),
      slug: prod.slug,
      name: prod.name,
      image: prod.images?.[0]?.url || "",
      variantId: String(variant._id),
      variantLabel: variant.label,
      price: variant.price,
      unitPrice,
      stock: variant.stock,
      quantity: item.quantity,
      lineTotal,
    });
  }

  return { items: hydrated, subtotal, itemCount, couponCode: cart.couponCode || null };
}

export async function GET(req: NextRequest) {
  try {
    const hasSession = req.cookies.get("ff_session")?.value;
    const hasGuest = req.cookies.get("ff_guest")?.value;
    if (!hasSession && !hasGuest) {
      return NextResponse.json({ items: [], subtotal: 0, itemCount: 0, couponCode: null });
    }
    const { cart } = await resolveCart(req, false);
    const data = await hydrateCart(cart);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/cart]", err);
    return NextResponse.json({ items: [], subtotal: 0, itemCount: 0, couponCode: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { productId, variantId, quantity = 1, mode = "add" } = await req.json();
    if (!productId || !variantId) {
      return NextResponse.json({ error: "Product and variant are required." }, { status: 400 });
    }

    await dbConnect();
    const product = await Product.findOne({ _id: productId, isActive: true }).lean();
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const variant = product.variants.find((v: { _id: unknown }) => String(v._id) === String(variantId));
    if (!variant) return NextResponse.json({ error: "Variant not found." }, { status: 404 });

    const { cart, newGuestId } = await resolveCart(req, true);
    if (!cart) return NextResponse.json({ error: "Could not initialize cart" }, { status: 500 });

    const existing = cart.items.find(
      (i: { product: unknown; variantId: unknown }) =>
        String(i.product) === String(productId) && String(i.variantId) === String(variantId)
    );

    const nextQty =
      mode === "set" ? Number(quantity) : (existing ? existing.quantity : 0) + Number(quantity);

    if (nextQty <= 0) {
      cart.items = cart.items.filter(
        (i: { product: unknown; variantId: unknown }) =>
          !(String(i.product) === String(productId) && String(i.variantId) === String(variantId))
      );
    } else {
      if (nextQty > variant.stock) {
        return NextResponse.json(
          { error: `Only ${variant.stock} available in stock.` },
          { status: 400 }
        );
      }
      if (existing) {
        existing.quantity = Math.min(50, nextQty);
      } else {
        cart.items.push({ product: productId, variantId, quantity: Math.min(50, nextQty) });
      }
    }

    await cart.save();
    const data = await hydrateCart(cart);
    const res = NextResponse.json(data);
    if (newGuestId) {
      res.cookies.set("ff_guest", newGuestId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 3600,
      });
    }
    return res;
  } catch (err) {
    console.error("[POST /api/cart]", err);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const variantId = searchParams.get("variantId");
    const { cart } = await resolveCart(req, false);
    if (!cart) return NextResponse.json({ items: [], subtotal: 0, itemCount: 0, couponCode: null });

    if (productId && variantId) {
      cart.items = cart.items.filter(
        (i: { product: unknown; variantId: unknown }) =>
          !(String(i.product) === productId && String(i.variantId) === variantId)
      );
    } else {
      cart.items = [];
      cart.couponCode = undefined;
    }
    await cart.save();
    const data = await hydrateCart(cart);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[DELETE /api/cart]", err);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}
