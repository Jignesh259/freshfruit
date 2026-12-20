import { Schema, model, models } from 'mongoose';

const addressSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    label: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
    fullName: { type: String, required: true },
    phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
    line1: { type: String, required: true },
    area: { type: String, required: true },
    landmark: String,
    city: { type: String, required: true },
    pincode: { type: String, required: true, match: /^\d{6}$/ },
    location: { lat: { type: Number, required: true }, lng: { type: Number, required: true } }, // map pin
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default models.Address || model('Address', addressSchema);
