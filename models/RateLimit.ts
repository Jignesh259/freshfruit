import { Schema, model, models } from 'mongoose';

// Free Mongo-based rate limiter / lockout (key = "login:ip:1.2.3.4" or "otp:email:x@y.com")
const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  lockedUntil: Date,
  expiresAt: { type: Date, required: true },
});
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default models.RateLimit || model('RateLimit', rateLimitSchema);
