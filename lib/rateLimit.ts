import { dbConnect } from "@/lib/db";
import RateLimit from "@/models/RateLimit";

export async function checkRateLimit({
  key,
  maxAttempts,
  windowMinutes,
  lockoutMinutes,
}: {
  key: string;
  maxAttempts: number;
  windowMinutes: number;
  lockoutMinutes: number;
}): Promise<{ allowed: boolean; retryAfterSeconds?: number; remaining: number }> {
  await dbConnect();
  const now = new Date();
  const doc = await RateLimit.findOne({ key });

  if (doc?.lockedUntil && doc.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((doc.lockedUntil.getTime() - now.getTime()) / 1000);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  if (!doc || doc.expiresAt <= now) {
    const expiresAt = new Date(now.getTime() + windowMinutes * 60 * 1000);
    await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, lockedUntil: null, expiresAt } },
      { upsert: true, new: true }
    );
    return { allowed: true, remaining: maxAttempts - 1 };
  }

  const nextCount = doc.count + 1;
  if (nextCount > maxAttempts) {
    const lockedUntil = new Date(now.getTime() + lockoutMinutes * 60 * 1000);
    const expiresAt = new Date(Math.max(doc.expiresAt.getTime(), lockedUntil.getTime()));
    await RateLimit.updateOne({ _id: doc._id }, { $set: { count: nextCount, lockedUntil, expiresAt } });
    return {
      allowed: false,
      retryAfterSeconds: lockoutMinutes * 60,
      remaining: 0,
    };
  }

  await RateLimit.updateOne({ _id: doc._id }, { $inc: { count: 1 } });
  return { allowed: true, remaining: Math.max(0, maxAttempts - nextCount) };
}

export async function resetRateLimit(key: string) {
  await dbConnect();
  await RateLimit.deleteOne({ key });
}
