import { Schema, model, models } from 'mongoose';

// One collection for all OTPs (admin login, register, reset password)
const otpSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    email: { type: String, required: true, lowercase: true, index: true },
    purpose: { type: String, enum: ['admin_login', 'register', 'reset_password', 'step_up'], required: true },
    codeHash: { type: String, required: true },       // HMAC-SHA256(code, OTP_PEPPER) — never store plain OTP
    attempts: { type: Number, default: 0 },           // lock after 5
    maxAttempts: { type: Number, default: 5 },
    resendCount: { type: Number, default: 0 },        // max 3 per hour
    lastSentAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },        // now + 5 min
    consumedAt: Date,                                 // one-time use
    ip: String,
  },
  { timestamps: true }
);
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL auto-delete
otpSchema.index({ email: 1, purpose: 1, createdAt: -1 });

export default models.Otp || model('Otp', otpSchema);
