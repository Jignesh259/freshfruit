import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import AdminSession from "@/models/AdminSession";

export const CUSTOMER_COOKIE = "ff_session";
export const ADMIN_PREAUTH_COOKIE = "ff_admin_preauth";
export const ADMIN_SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-admin_session" : "ff_admin_session";

function getJwtSecret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is missing");
  return new TextEncoder().encode(s);
}

function getAdminJwtSecret() {
  const s = process.env.ADMIN_JWT_SECRET;
  if (!s) throw new Error("ADMIN_JWT_SECRET is missing");
  return new TextEncoder().encode(s);
}

export function isEmailAdminAllowed(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS || "";
  const list = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase().trim());
}

export async function signCustomerToken(payload: { userId: string; email: string; name: string }) {
  return new SignJWT({ sub: payload.userId, email: payload.email, name: payload.name, role: "customer" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyCustomerToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.role !== "customer" || !payload.sub) return null;
    return payload as { sub: string; email: string; name: string; role: "customer" };
  } catch {
    return null;
  }
}

export async function getCustomerFromCookies() {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifyCustomerToken(token);
  if (!payload) return null;
  await dbConnect();
  const user = await User.findById(payload.sub).select("-password").lean();
  if (!user || !user.isActive || user.role !== "customer") return null;
  return user;
}

export async function signAdminPreAuthToken(payload: { userId: string; email: string; otpId: string }) {
  return new SignJWT({
    sub: payload.userId,
    email: payload.email,
    otpId: payload.otpId,
    purpose: "admin_preauth",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(getAdminJwtSecret());
}

export async function verifyAdminPreAuthToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAdminJwtSecret());
    if (payload.purpose !== "admin_preauth" || !payload.sub || !payload.email) return null;
    return payload as { sub: string; email: string; otpId: string; purpose: "admin_preauth" };
  } catch {
    return null;
  }
}

export async function createAdminSession({
  userId,
  email,
  ip,
  userAgent,
}: {
  userId: string;
  email: string;
  ip: string;
  userAgent: string;
}) {
  await dbConnect();
  const hours = Number(process.env.ADMIN_SESSION_HOURS || 8);
  const jti = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

  await AdminSession.create({
    user: userId,
    jti,
    ip,
    userAgent,
    lastOtpAt: new Date(),
    expiresAt,
  });

  const token = await new SignJWT({ sub: userId, email, jti, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${hours}h`)
    .sign(getAdminJwtSecret());

  return { token, jti, expiresAt, maxAgeSeconds: hours * 3600 };
}

export async function verifyAdminJwtOnly(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAdminJwtSecret());
    if (payload.role !== "admin" || !payload.sub || !payload.jti || !payload.email) return null;
    return payload as { sub: string; email: string; jti: string; role: "admin" };
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifyAdminJwtOnly(token);
  if (!payload) return null;
  if (!isEmailAdminAllowed(payload.email)) return null;

  await dbConnect();
  const session = await AdminSession.findOne({
    jti: payload.jti,
    user: payload.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;

  const user = await User.findById(payload.sub).select("-password").lean();
  if (!user || !user.isActive || user.role !== "admin") return null;
  if (!isEmailAdminAllowed(user.email)) return null;

  return { user, session, jti: payload.jti };
}

export function verifyOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin non-fetch or server calls
  const host = req.headers.get("host");
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}
