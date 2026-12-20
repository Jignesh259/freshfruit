import { Schema, model, models } from 'mongoose';

const returnSchema = new Schema(
  {
    returnNumber: { type: String, required: true, unique: true },          // RT-xxxx
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        variantId: Schema.Types.ObjectId,
        name: String,
        quantity: { type: Number, required: true, min: 1 },
        reason: { type: String, enum: ['damaged', 'rotten', 'wrong_item', 'quality', 'missing'], required: true },
        restock: { type: Boolean, default: false },                        // admin decides (spoiled = false)
      },
    ],
    note: String,
    photos: [{ url: String, publicId: String }],                           // required for damaged/rotten
    resolution: { type: String, enum: ['refund', 'replacement', 'store_credit'], default: 'refund' },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'pickup_scheduled', 'refunded', 'replaced'],
      default: 'requested',
      index: true,
    },
    adminNote: String,
    refund: { amount: Number, method: { type: String, enum: ['cash', 'upi', 'store_credit'] }, reference: String, paidAt: Date },
    statusHistory: [{ status: String, note: String, by: { type: Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export default models.ReturnRequest || model('ReturnRequest', returnSchema);
