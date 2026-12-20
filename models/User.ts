import { Schema, model, models, InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    password: { type: String, required: true, minlength: 8, select: false }, // bcrypt hash (cost 12)
    phone: { type: String, trim: true, match: /^[6-9]\d{9}$/ },               // Indian mobile
    role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
    avatar: String,
    isEmailVerified: { type: Boolean, default: false },  // set true after register OTP
    isActive: { type: Boolean, default: true, index: true },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

export type IUser = InferSchemaType<typeof userSchema>;
export default models.User || model('User', userSchema);
