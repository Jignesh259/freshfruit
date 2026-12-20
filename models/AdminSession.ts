import { Schema, model, models } from 'mongoose';

// JWT jti stored here so logout / "logout all devices" really revokes access
const adminSessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jti: { type: String, required: true, unique: true },
    ip: String,
    userAgent: String,
    lastOtpAt: { type: Date, default: Date.now },     // for step-up OTP on sensitive actions
    revokedAt: Date,
    expiresAt: { type: Date, required: true },        // now + 8h
  },
  { timestamps: true }
);
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default models.AdminSession || model('AdminSession', adminSessionSchema);
