import { Schema, model, models } from 'mongoose';

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: String,
    type: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: 0 },
    maxDiscount: Number,                                  // cap for percent coupons
    minOrderAmount: { type: Number, default: 0 },
    usageLimit: Number,                                   // total uses
    perUserLimit: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },
    usedBy: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, count: Number }],
    startsAt: Date,
    expiresAt: Date,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default models.Coupon || model('Coupon', couponSchema);
