import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import Otp from "@/models/Otp";
import { sendOtpEmail } from "@/lib/email";

export type OtpPurpose = "admin_login" | "register" | "reset_password" | "step_up";

function getPepper(): string {
  const pepper = process.env.OTP_PEPPER;
  if (!pepper) throw new Error("OTP_PEPPER is missing");
  return pepper;
}

export function hashOtp(code: string): string {
  return crypto.createHmac("sha256", getPepper()).update(code).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function createOtp({
  email,
  purpose,
  userId,
  ip,
}: {
  email: string;
  purpose: OtpPurpose;
  userId?: string;
  ip?: string;
}): Promise<{ ok: true; otpId: string; cooldownSeconds?: number } | { ok: false; error: string; retryAfterSeconds?: number }> {
  await dbConnect();
  const normalizedEmail = email.toLowerCase().trim();
  const now = new Date();
  const cooldownSec = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
  const expiryMin = Number(process.env.OTP_EXPIRY_MINUTES || 5);
  const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS || 5);

  const recent = await Otp.findOne({
    email: normalizedEmail,
    purpose,
    consumedAt: null,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (recent) {
    const elapsedSec = (now.getTime() - new Date(recent.lastSentAt).getTime()) / 1000;
    if (elapsedSec < cooldownSec) {
      return {
        ok: false,
        error: `Please wait ${Math.ceil(cooldownSec - elapsedSec)}s before requesting another code.`,
        retryAfterSeconds: Math.ceil(cooldownSec - elapsedSec),
      };
    }
  }

  // Max 3 resends per hour
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const sentLastHour = await Otp.countDocuments({
    email: normalizedEmail,
    purpose,
    createdAt: { $gte: oneHourAgo },
  });
  if (sentLastHour >= 4) {
    return {
      ok: false,
      error: "Too many OTP requests. Please try again in an hour.",
      retryAfterSeconds: 3600,
    };
  }

  // Invalidate previous unconsumed OTPs for same email+purpose
  await Otp.updateMany(
    { email: normalizedEmail, purpose, consumedAt: null },
    { $set: { consumedAt: now } }
  );

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashOtp(code);
  const expiresAt = new Date(now.getTime() + expiryMin * 60 * 1000);

  const otpDoc = await Otp.create({
    user: userId || undefined,
    email: normalizedEmail,
    purpose,
    codeHash,
    attempts: 0,
    maxAttempts,
    resendCount: sentLastHour,
    lastSentAt: now,
    expiresAt,
    ip,
  });

  await sendOtpEmail(normalizedEmail, code, purpose);

  return { ok: true, otpId: String(otpDoc._id), cooldownSeconds: cooldownSec };
}

export async function verifyOtp({
  email,
  purpose,
  code,
}: {
  email: string;
  purpose: OtpPurpose;
  code: string;
}): Promise<{ ok: true; userId?: string } | { ok: false; error: string; locked?: boolean; attemptsLeft?: number }> {
  await dbConnect();
  const normalizedEmail = email.toLowerCase().trim();
  const now = new Date();

  const otpDoc = await Otp.findOne({
    email: normalizedEmail,
    purpose,
    consumedAt: null,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (!otpDoc) {
    return { ok: false, error: "Verification code expired or invalid." };
  }

  if (otpDoc.attempts >= otpDoc.maxAttempts) {
    await Otp.updateOne({ _id: otpDoc._id }, { $set: { consumedAt: now } });
    return { ok: false, error: "Too many failed attempts. Please request a new code.", locked: true };
  }

  const candidateHash = hashOtp(code.trim());
  const valid = safeEqualHex(otpDoc.codeHash, candidateHash);

  if (!valid) {
    const nextAttempts = otpDoc.attempts + 1;
    const locked = nextAttempts >= otpDoc.maxAttempts;
    await Otp.updateOne(
      { _id: otpDoc._id },
      {
        $inc: { attempts: 1 },
        ...(locked ? { $set: { consumedAt: now } } : {}),
      }
    );
    return {
      ok: false,
      error: locked
        ? "Too many wrong attempts. Verification code invalidated."
        : "Invalid verification code.",
      locked,
      attemptsLeft: Math.max(0, otpDoc.maxAttempts - nextAttempts),
    };
  }

  // One-time use: mark consumed (and delete for admin_login)
  if (purpose === "admin_login") {
    await Otp.deleteOne({ _id: otpDoc._id });
  } else {
    await Otp.updateOne({ _id: otpDoc._id }, { $set: { consumedAt: now } });
  }

  return { ok: true, userId: otpDoc.user ? String(otpDoc.user) : undefined };
}
