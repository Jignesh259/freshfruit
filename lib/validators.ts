import { z } from "zod";

const cleanName75 = (label: string, min = 2) =>
  z
    .string()
    .refine((v) => !v.startsWith(" "), `${label} cannot start with a space`)
    .refine((v) => v.trim().length >= min, `${label} must be at least ${min} characters`)
    .refine((v) => v.length <= 75, `${label} must be at most 75 characters`)
    .refine((v) => /^[a-zA-Z ]+$/.test(v), `${label} can only contain letters and spaces`);

const cleanText75 = (label: string, min = 2) =>
  z
    .string()
    .refine((v) => !v.startsWith(" "), `${label} cannot start with a space`)
    .refine((v) => v.trim().length >= min, `${label} must be at least ${min} characters`)
    .refine((v) => v.length <= 75, `${label} must be at most 75 characters`)
    .refine((v) => /^[a-zA-Z0-9 ]+$/.test(v), `${label} cannot contain special characters`);

const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(16, "Password must be at most 16 characters")
  .refine((v) => !/\s/.test(v), "Password cannot contain spaces");

export const registerSchema = z.object({
  name: cleanName75("Name", 2),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: passwordRule,
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Phone number must be exactly 10 digits")
    .optional()
    .or(z.literal("")),
});

export const verifyEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  newPassword: passwordRule,
});

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const adminVerifyOtpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter 6-digit OTP"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  unitType: z.enum(["kg", "dozen", "piece", "box", "litre"]).default("kg"),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const variantInputSchema = z.object({
  _id: z.string().optional(),
  label: z.string().trim().min(1).max(40),
  sku: z.string().trim().max(40).optional(),
  price: z.coerce.number().min(0),
  discountPrice: z.coerce.number().min(0).optional().nullable(),
  stock: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).optional(),
  category: z.string().min(1, "Category is required"),
  description: z.string().trim().max(2000).optional(),
  images: z.array(z.object({ url: z.string().url(), publicId: z.string().optional() })).default([]),
  origin: z.string().trim().max(120).optional(),
  nutrition: z.array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) })).default([]),
  variants: z.array(variantInputSchema).min(1, "At least one variant is required"),
  isSeasonal: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const addressSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  fullName: cleanName75("Full Name", 2),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Phone number must be exactly 10 digits"),
  line1: cleanText75("Address", 3),
  area: cleanText75("Area", 2),
  landmark: z.string().trim().max(75).optional(),
  city: cleanText75("City", 2),
  pincode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit pincode required"),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  isDefault: z.boolean().optional(),
});

export const deliverySettingsSchema = z.object({
  serviceCity: z.string().trim().min(2).max(80),
  store: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    address: z.string().trim().max(250).optional(),
  }),
  maxRadiusKm: z.coerce.number().min(0.5).max(100),
  allowedPincodes: z.array(z.string().regex(/^\d{6}$/)).default([]),
  deliveryFee: z.coerce.number().min(0),
  freeDeliveryAbove: z.coerce.number().min(0),
  minOrderAmount: z.coerce.number().min(0),
  slots: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(60),
        startHour: z.coerce.number().int().min(0).max(23),
        endHour: z.coerce.number().int().min(0).max(24),
        isActive: z.boolean().default(true),
      })
    )
    .min(1),
  isDeliveryOpen: z.boolean(),
  closedMessage: z.string().trim().max(300).optional(),
  returnWindowHours: z.coerce.number().int().min(1).max(168).default(24),
});

export const checkoutSchema = z.object({
  addressId: z.string().optional(),
  shippingAddress: addressSchema.optional(),
  deliverySlot: z.object({
    date: z.string().min(1),
    label: z.string().min(1),
  }),
  couponCode: z.string().trim().toUpperCase().optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().min(8).max(100),
});

export const returnRequestSchema = z.object({
  orderId: z.string().min(1),
  items: z
    .array(
      z.object({
        product: z.string().min(1),
        variantId: z.string().optional(),
        quantity: z.coerce.number().int().min(1),
        reason: z.enum(["damaged", "rotten", "wrong_item", "quality", "missing"]),
      })
    )
    .min(1),
  note: z.string().trim().max(500).optional(),
  photos: z.array(z.object({ url: z.string().min(1), publicId: z.string().optional() })).default([]),
  resolution: z.enum(["refund", "replacement", "store_credit"]).default("refund"),
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(24),
  description: z.string().trim().max(200).optional(),
  type: z.enum(["percent", "flat"]),
  value: z.coerce.number().min(1),
  maxDiscount: z.coerce.number().min(0).optional().nullable(),
  minOrderAmount: z.coerce.number().min(0).default(0),
  usageLimit: z.coerce.number().int().min(1).optional().nullable(),
  perUserLimit: z.coerce.number().int().min(1).default(1),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(600),
});
