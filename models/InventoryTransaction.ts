import { Schema, model, models } from 'mongoose';

// Every stock change is logged (audit trail)
const invSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variantId: Schema.Types.ObjectId,
    type: { type: String, enum: ['purchase', 'sale', 'cancel_restore', 'return', 'adjustment', 'wastage'], required: true },
    change: { type: Number, required: true },               // +/- quantity
    stockAfter: { type: Number, required: true },
    reference: { type: Schema.Types.ObjectId },             // Order / ReturnRequest id
    note: String,
    by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
invSchema.index({ createdAt: -1 });

export default models.InventoryTransaction || model('InventoryTransaction', invSchema);
