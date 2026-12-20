import { Schema, model, models } from 'mongoose';

// Admin can create ANY category type (Seasonal, Citrus, Exotic, Gift Boxes ...)
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, maxlength: 300 },
    image: { url: String, publicId: String },            // Cloudinary
    unitType: { type: String, enum: ['kg', 'dozen', 'piece', 'box', 'litre'], default: 'kg' },
    sortOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default models.Category || model('Category', categorySchema);
