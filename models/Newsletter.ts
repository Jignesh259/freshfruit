import { Schema, model, models } from 'mongoose';

const newsletterSchema = new Schema(
  { email: { type: String, required: true, unique: true, lowercase: true }, isActive: { type: Boolean, default: true } },
  { timestamps: true }
);

export default models.Newsletter || model('Newsletter', newsletterSchema);
