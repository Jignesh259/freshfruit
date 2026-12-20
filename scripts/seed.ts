import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local if running via tsx CLI
try {
  const envPath = resolve(process.cwd(), ".env.local");
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
} catch {
  // ignore if .env.local not present
}

import bcrypt from "bcryptjs";
import { dbConnect } from "../lib/db";
import User from "../models/User";
import Category from "../models/Category";
import Product from "../models/Product";
import DeliverySettings from "../models/DeliverySettings";
import Coupon from "../models/Coupon";

const SEED_CATEGORIES = [
  {
    name: "Seasonal Harvest",
    slug: "seasonal-harvest",
    description: "Sun-ripened regional classics picked at peak sweetness.",
    image: { url: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80" },
    unitType: "kg",
    sortOrder: 1,
  },
  {
    name: "Exotic & Imported",
    slug: "exotic-imported",
    description: "Dragon fruit, avocados, kiwis, and rare orchard finds.",
    image: { url: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=900&q=80" },
    unitType: "piece",
    sortOrder: 2,
  },
  {
    name: "Citrus & Juicy",
    slug: "citrus-juicy",
    description: "Vitamin-C rich oranges, sweet lime, and mandarins.",
    image: { url: "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=900&q=80" },
    unitType: "kg",
    sortOrder: 3,
  },
  {
    name: "Fresh Berries",
    slug: "fresh-berries",
    description: "Chilled punnets of strawberries, blueberries, and mulberries.",
    image: { url: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=80" },
    unitType: "box",
    sortOrder: 4,
  },
  {
    name: "Dry Fruits & Nuts",
    slug: "dry-fruits-nuts",
    description: "Hand-graded Kashmir walnuts, almonds, and Medjool dates.",
    image: { url: "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?auto=format&fit=crop&w=900&q=80" },
    unitType: "kg",
    sortOrder: 5,
  },
  {
    name: "Orchard Gift Boxes",
    slug: "orchard-gift-boxes",
    description: "Curated festive fruit hampers packed in eco-friendly crates.",
    image: { url: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80" },
    unitType: "box",
    sortOrder: 6,
  },
];

const SEED_PRODUCTS = [
  {
    name: "Valsad Alphonso Mango",
    slug: "valsad-alphonso-mango",
    categorySlug: "seasonal-harvest",
    origin: "Bulsar & Valsad Orchards",
    description: "Carbide-free, hay-ripened Alphonso mangoes with rich saffron pulp and unmistakable aroma.",
    images: [{ url: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin C", value: "36 mg / 100g" },
      { label: "Natural Brix", value: "18.5°" },
    ],
    variants: [
      { label: "1 kg (4–5 pcs)", price: 320, discountPrice: 279, stock: 45, lowStockThreshold: 8 },
      { label: "1 Dozen Box", price: 899, discountPrice: 799, stock: 22, lowStockThreshold: 5 },
    ],
    isSeasonal: true,
    isFeatured: true,
    soldCount: 148,
    ratingAvg: 4.9,
    ratingCount: 42,
  },
  {
    name: "Gir Kesar Mango",
    slug: "gir-kesar-mango",
    categorySlug: "seasonal-harvest",
    origin: "Talala Gir, Gujarat",
    description: "Sweet, fibrous-free Kesar mangoes known for their deep orange hue and honeyed finish.",
    images: [{ url: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin A", value: "1082 IU" },
      { label: "Fiber", value: "1.6 g / 100g" },
    ],
    variants: [
      { label: "1 kg", price: 240, discountPrice: 210, stock: 60, lowStockThreshold: 10 },
      { label: "3 kg Crate", price: 690, discountPrice: 599, stock: 18, lowStockThreshold: 5 },
    ],
    isSeasonal: true,
    isFeatured: true,
    soldCount: 112,
    ratingAvg: 4.8,
    ratingCount: 31,
  },
  {
    name: "Kashmir Honeycrisp Apple",
    slug: "kashmir-honeycrisp-apple",
    categorySlug: "seasonal-harvest",
    origin: "Shopian, Kashmir",
    description: "Crisp, ultra-juicy mountain apples harvested from high-altitude orchards.",
    images: [{ url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Dietary Fiber", value: "2.4 g / 100g" },
      { label: "Calories", value: "52 kcal" },
    ],
    variants: [
      { label: "500 g", price: 110, discountPrice: 95, stock: 50, lowStockThreshold: 8 },
      { label: "1 kg", price: 210, discountPrice: 185, stock: 40, lowStockThreshold: 8 },
    ],
    isSeasonal: false,
    isFeatured: true,
    soldCount: 95,
    ratingAvg: 4.7,
    ratingCount: 24,
  },
  {
    name: "Pink Dragon Fruit",
    slug: "pink-dragon-fruit",
    categorySlug: "exotic-imported",
    origin: "Kutch Sustainable Farms",
    description: "Vibrant magenta-flesh dragon fruit packed with antioxidants and subtle kiwi-pear sweetness.",
    images: [{ url: "https://images.unsplash.com/photo-1527325678964-54921661f888?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Antioxidants", value: "High Betalains" },
      { label: "Iron", value: "0.7 mg / 100g" },
    ],
    variants: [
      { label: "1 Piece (~400g)", price: 120, discountPrice: 99, stock: 35, lowStockThreshold: 6 },
      { label: "Pack of 3", price: 340, discountPrice: 279, stock: 20, lowStockThreshold: 5 },
    ],
    isSeasonal: false,
    isFeatured: true,
    soldCount: 78,
    ratingAvg: 4.8,
    ratingCount: 19,
  },
  {
    name: "Hass Avocado (Ripe)",
    slug: "hass-avocado-ripe",
    categorySlug: "exotic-imported",
    origin: "Coorg & Imported",
    description: "Creamy, buttery Hass avocados ready-to-eat within 24 hours for toast and guacamole.",
    images: [{ url: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Healthy Fats", value: "15 g / 100g" },
      { label: "Potassium", value: "485 mg" },
    ],
    variants: [
      { label: "1 Piece", price: 145, discountPrice: 125, stock: 28, lowStockThreshold: 5 },
      { label: "Pack of 2", price: 280, discountPrice: 239, stock: 18, lowStockThreshold: 5 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 64,
    ratingAvg: 4.6,
    ratingCount: 15,
  },
  {
    name: "Zespri Green Kiwi",
    slug: "zespri-green-kiwi",
    categorySlug: "exotic-imported",
    origin: "New Zealand",
    description: "Tangy-sweet emerald kiwis loaded with digestive enzymes and Vitamin C.",
    images: [{ url: "https://images.unsplash.com/photo-1585059895524-72359e06133a?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin C", value: "92 mg / 100g" },
      { label: "Actinidin", value: "Natural Enzyme" },
    ],
    variants: [
      { label: "Pack of 3", price: 150, discountPrice: 129, stock: 40, lowStockThreshold: 8 },
      { label: "Pack of 6", price: 290, discountPrice: 249, stock: 25, lowStockThreshold: 5 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 81,
    ratingAvg: 4.7,
    ratingCount: 22,
  },
  {
    name: "Nagpur Mandarin Orange",
    slug: "nagpur-mandarin-orange",
    categorySlug: "citrus-juicy",
    origin: "Nagpur, Maharashtra",
    description: "Easy-peel sweet-tart mandarins bursting with fragrant citrus juice.",
    images: [{ url: "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin C", value: "53 mg / 100g" },
      { label: "Hydration", value: "87% Water" },
    ],
    variants: [
      { label: "500 g", price: 70, discountPrice: 59, stock: 55, lowStockThreshold: 10 },
      { label: "1 kg", price: 130, discountPrice: 109, stock: 48, lowStockThreshold: 10 },
    ],
    isSeasonal: true,
    isFeatured: true,
    soldCount: 130,
    ratingAvg: 4.8,
    ratingCount: 35,
  },
  {
    name: "Sweet Mosambi (Juicing)",
    slug: "sweet-mosambi-juicing",
    categorySlug: "citrus-juicy",
    origin: "Jalna Citrus Belt",
    description: "Thin-skinned, extra-juicy sweet lime ideal for fresh morning cold-pressed juice.",
    images: [{ url: "https://images.unsplash.com/photo-1582979512210-99b6a53386f9?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin C", value: "50 mg / 100g" },
      { label: "Potassium", value: "490 mg" },
    ],
    variants: [
      { label: "1 kg", price: 95, discountPrice: 79, stock: 65, lowStockThreshold: 10 },
      { label: "2 kg", price: 180, discountPrice: 149, stock: 35, lowStockThreshold: 8 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 88,
    ratingAvg: 4.6,
    ratingCount: 18,
  },
  {
    name: "Mahabaleshwar Strawberry",
    slug: "mahabaleshwar-strawberry",
    categorySlug: "fresh-berries",
    origin: "Mahabaleshwar Hills",
    description: "Hand-picked ruby strawberries delivered chilled within 24 hours of harvest.",
    images: [{ url: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Vitamin C", value: "59 mg / 100g" },
      { label: "Manganese", value: "0.4 mg" },
    ],
    variants: [
      { label: "200 g Punnet", price: 140, discountPrice: 119, stock: 30, lowStockThreshold: 6 },
      { label: "400 g Family Pack", price: 270, discountPrice: 229, stock: 16, lowStockThreshold: 4 },
    ],
    isSeasonal: true,
    isFeatured: true,
    soldCount: 104,
    ratingAvg: 4.9,
    ratingCount: 29,
  },
  {
    name: "Fresh Peruvian Blueberry",
    slug: "fresh-peruvian-blueberry",
    categorySlug: "fresh-berries",
    origin: "Cold-Chain Air Import",
    description: "Plump, crisp antioxidant-rich blueberries for smoothies, bowls, and snacking.",
    images: [{ url: "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Anthocyanins", value: "Very High" },
      { label: "Vitamin K", value: "19 mcg" },
    ],
    variants: [
      { label: "125 g Punnet", price: 240, discountPrice: 199, stock: 24, lowStockThreshold: 5 },
      { label: "250 g Twin Pack", price: 460, discountPrice: 389, stock: 12, lowStockThreshold: 4 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 52,
    ratingAvg: 4.8,
    ratingCount: 14,
  },
  {
    name: "Bhagwa Pomegranate",
    slug: "bhagwa-pomegranate",
    categorySlug: "seasonal-harvest",
    origin: "Solapur, Maharashtra",
    description: "Deep-red, soft-seeded Bhagwa arils bursting with sweet ruby juice.",
    images: [{ url: "https://images.unsplash.com/photo-1541344999736-83eca272f6fc?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Polyphenols", value: "High" },
      { label: "Folate", value: "38 mcg" },
    ],
    variants: [
      { label: "500 g", price: 110, discountPrice: 95, stock: 42, lowStockThreshold: 8 },
      { label: "1 kg", price: 210, discountPrice: 179, stock: 34, lowStockThreshold: 8 },
    ],
    isSeasonal: false,
    isFeatured: true,
    soldCount: 116,
    ratingAvg: 4.8,
    ratingCount: 27,
  },
  {
    name: "Medjool King Dates",
    slug: "medjool-king-dates",
    categorySlug: "dry-fruits-nuts",
    origin: "Jordan Valley",
    description: "Caramel-soft jumbo Medjool dates with natural sweetness and zero added sugar.",
    images: [{ url: "https://images.unsplash.com/photo-1596591606975-97ee5cef3a1e?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Potassium", value: "696 mg / 100g" },
      { label: "Iron", value: "0.9 mg" },
    ],
    variants: [
      { label: "250 g Box", price: 320, discountPrice: 279, stock: 30, lowStockThreshold: 5 },
      { label: "500 g Box", price: 610, discountPrice: 529, stock: 18, lowStockThreshold: 4 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 47,
    ratingAvg: 4.9,
    ratingCount: 16,
  },
  {
    name: "California Roasted Almonds",
    slug: "california-roasted-almonds",
    categorySlug: "dry-fruits-nuts",
    origin: "California Grade-A",
    description: "Crunchy, lightly roasted whole almonds sealed fresh for daily nutrition.",
    images: [{ url: "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Protein", value: "21 g / 100g" },
      { label: "Vitamin E", value: "25.6 mg" },
    ],
    variants: [
      { label: "250 g Pouch", price: 290, discountPrice: 249, stock: 40, lowStockThreshold: 6 },
      { label: "500 g Pouch", price: 560, discountPrice: 479, stock: 25, lowStockThreshold: 5 },
    ],
    isSeasonal: false,
    isFeatured: false,
    soldCount: 63,
    ratingAvg: 4.7,
    ratingCount: 19,
  },
  {
    name: "Grand Orchard Wellness Hamper",
    slug: "grand-orchard-wellness-hamper",
    categorySlug: "orchard-gift-boxes",
    origin: "Curated in Valsad",
    description: "Hand-woven bamboo basket with apples, kiwis, dragon fruit, pomegranate, and Medjool dates.",
    images: [{ url: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80" }],
    nutrition: [
      { label: "Assortment", value: "6 Premium Fruits" },
      { label: "Weight", value: "~3.2 kg" },
    ],
    variants: [
      { label: "Classic Basket", price: 1199, discountPrice: 999, stock: 15, lowStockThreshold: 3 },
      { label: "Royal Celebration Box", price: 1899, discountPrice: 1599, stock: 10, lowStockThreshold: 3 },
    ],
    isSeasonal: false,
    isFeatured: true,
    soldCount: 41,
    ratingAvg: 5.0,
    ratingCount: 18,
  },
];

async function seed() {
  await dbConnect();
  console.log("Connected to MongoDB Atlas.");

  // 1. Admin user
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "jigneshjagatiya9@gmail.com").toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "FreshFruitAdmin@2026";
  const adminName = process.env.SEED_ADMIN_NAME || "Owner";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: adminName,
        email: adminEmail,
        password: passwordHash,
        role: "admin",
        isEmailVerified: true,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );
  console.log(`Admin user ready: ${adminEmail}`);

  // 2. Delivery settings
  await DeliverySettings.findOneAndUpdate(
    { key: "default" },
    {
      $setOnInsert: {
        key: "default",
        serviceCity: process.env.SEED_CITY || "Valsad",
        store: {
          lat: Number(process.env.SEED_STORE_LAT || 20.5992),
          lng: Number(process.env.SEED_STORE_LNG || 72.9342),
          address: "Orchard Hub, Station Road, Valsad, Gujarat",
        },
        maxRadiusKm: Number(process.env.SEED_RADIUS_KM || 5),
        allowedPincodes: [],
        deliveryFee: Number(process.env.SEED_DELIVERY_FEE || 30),
        freeDeliveryAbove: Number(process.env.SEED_FREE_DELIVERY_ABOVE || 500),
        minOrderAmount: 99,
        slots: [
          { label: "Morning (8 AM – 11 AM)", startHour: 8, endHour: 11, isActive: true },
          { label: "Afternoon (12 PM – 3 PM)", startHour: 12, endHour: 15, isActive: true },
          { label: "Evening (5 PM – 8 PM)", startHour: 17, endHour: 20, isActive: true },
        ],
        isDeliveryOpen: true,
        closedMessage: "We are currently restocking fresh harvests. Back soon!",
        returnWindowHours: Number(process.env.SEED_RETURN_WINDOW_HOURS || 24),
      },
    },
    { upsert: true }
  );
  console.log("Delivery settings ready.");

  // 3. Categories
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, isActive: true } },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, String(doc._id));
  }
  console.log(`Seeded ${categoryMap.size} categories.`);

  // 4. Products
  for (const p of SEED_PRODUCTS) {
    const catId = categoryMap.get(p.categorySlug);
    if (!catId) continue;
    await Product.findOneAndUpdate(
      { slug: p.slug },
      {
        $setOnInsert: {
          name: p.name,
          slug: p.slug,
          category: catId,
          origin: p.origin,
          description: p.description,
          images: p.images,
          nutrition: p.nutrition,
          variants: p.variants,
          isSeasonal: p.isSeasonal,
          isFeatured: p.isFeatured,
          isActive: true,
          soldCount: p.soldCount,
          ratingAvg: p.ratingAvg,
          ratingCount: p.ratingCount,
        },
      },
      { upsert: true }
    );
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} products.`);

  // 5. Sample Coupon
  await Coupon.findOneAndUpdate(
    { code: "FRESH10" },
    {
      $setOnInsert: {
        code: "FRESH10",
        description: "10% off on orders above ₹299 (up to ₹100)",
        type: "percent",
        value: 10,
        maxDiscount: 100,
        minOrderAmount: 299,
        perUserLimit: 3,
        isActive: true,
      },
    },
    { upsert: true }
  );
  console.log("Sample coupon FRESH10 ready.");

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
