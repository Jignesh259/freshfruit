import { Schema, model, models } from 'mongoose';

export const ORDER_STATUS = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'] as const;

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: Schema.Types.ObjectId,
    // snapshots — product can change later, order must not
    name: { type: String, required: true },
    image: String,
    variantLabel: String,
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },          // FF-240101-AB12
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: {
      fullName: String, phone: String, line1: String, area: String, landmark: String,
      city: String, pincode: String,
      location: { lat: Number, lng: Number },
    },
    distanceKm: Number,                                                    // computed server-side (Haversine)
    deliverySlot: { date: Date, label: String },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: String,
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['COD'], default: 'COD' },
    paymentStatus: { type: String, enum: ['pending', 'collected', 'partially_refunded', 'refunded'], default: 'pending' },
    status: { type: String, enum: ORDER_STATUS, default: 'pending', index: true },
    statusHistory: [{ status: String, note: String, by: { type: Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
    notes: String,
    idempotencyKey: { type: String, unique: true, sparse: true },          // double-click protection
    deliveredAt: Date,
    returnEligibleUntil: Date,                                             // deliveredAt + returnWindowHours
    cancelledReason: String,
  },
  { timestamps: true }
);
orderSchema.index({ createdAt: -1 });
orderSchema.index({ user: 1, createdAt: -1 });

export default models.Order || model('Order', orderSchema);
