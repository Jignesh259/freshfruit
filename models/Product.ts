import { Schema, model, models } from 'mongoose';

const variantSchema = new Schema(
  {
    label: { type: String, required: true },             // "500 g", "1 kg", "Dozen"
    sku: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },     // MRP
    discountPrice: { type: Number, min: 0 },             // selling price if discounted
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
  },
  { _id: true }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: String,
    images: [{ url: String, publicId: String }],
    origin: String,                                       // "Kesar mango – Gir"
    nutrition: [{ label: String, value: String }],
    variants: { type: [variantSchema], validate: (v: unknown[]) => v.length > 0 },
    isSeasonal: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    soldCount: { type: Number, default: 0, index: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });

export default models.Product || model('Product', productSchema);
