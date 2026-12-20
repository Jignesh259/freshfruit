import { Schema, model, models } from 'mongoose';

// SINGLE document (key = 'default'), editable from admin panel
const deliverySettingsSchema = new Schema(
  {
    key: { type: String, default: 'default', unique: true },
    serviceCity: { type: String, required: true },
    store: { lat: { type: Number, required: true }, lng: { type: Number, required: true }, address: String },
    maxRadiusKm: { type: Number, required: true, min: 0.5, default: 5 },
    allowedPincodes: [{ type: String, match: /^\d{6}$/ }],   // optional allow-list (empty = radius only)
    deliveryFee: { type: Number, default: 30, min: 0 },
    freeDeliveryAbove: { type: Number, default: 500, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    slots: [{ label: String, startHour: Number, endHour: Number, isActive: { type: Boolean, default: true } }],
    isDeliveryOpen: { type: Boolean, default: true },        // master on/off
    closedMessage: String,
    returnWindowHours: { type: Number, default: 24 },        // return request window after delivery
  },
  { timestamps: true }
);

export default models.DeliverySettings || model('DeliverySettings', deliverySettingsSchema);
