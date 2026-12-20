import { Schema, model, models } from 'mongoose';

const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true, sparse: true },
    guestId: { type: String, index: true, sparse: true },    // cookie id for guests; merged on login
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        variantId: { type: Schema.Types.ObjectId, required: true },
        quantity: { type: Number, required: true, min: 1, max: 50 },
      },
    ],
    couponCode: String,
    expiresAt: Date,                                         // guest carts auto-clean (30 days)
  },
  { timestamps: true }
);
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default models.Cart || model('Cart', cartSchema);
