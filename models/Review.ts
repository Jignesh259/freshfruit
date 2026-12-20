import { Schema, model, models } from 'mongoose';

const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },   // verified purchase
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: String,
    comment: { type: String, maxlength: 1000 },
    isApproved: { type: Boolean, default: true },
  },
  { timestamps: true }
);
reviewSchema.index({ product: 1, user: 1 }, { unique: true }); // one review per user per product

export default models.Review || model('Review', reviewSchema);
