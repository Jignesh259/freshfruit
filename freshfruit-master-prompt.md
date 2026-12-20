# FreshFruit — Master Prompt (Next.js + MongoDB Atlas)

> Ye poora prompt Claude Code / Cursor / any AI coding tool me paste karo.
> Project.zip bhi attach karo (existing code reference ke liye).

---

## 0. ROLE & GOAL

You are a senior full-stack engineer. Build/upgrade **FreshFruit**, a single-city fruit-selling e-commerce website for a local shop owner.

- **Stack (fixed):** Next.js 15 (App Router) + TypeScript, Tailwind CSS, shadcn/ui, Motion (framer-motion), MongoDB Atlas **M0 free** via Mongoose, Zod, `jose` (JWT), `bcryptjs`, Nodemailer, Cloudinary (free) for images.
- **Deploy target:** Vercel free + Atlas M0 free. No paid service anywhere.
- **Payment:** **Cash on Delivery only.** Remove/disable the Razorpay slot.
- **Language of UI:** English (Indian rupee ₹, Indian phone/pincode formats).

### Existing code (Project.zip) — IMPORTANT
The zip currently contains **Express + React (Vite) MERN**, not Next.js. Do NOT rewrite business logic from scratch. **Port** it into Next.js:

- `server/models/*` → `src/models/*` (Mongoose models, keep schemas: User, Product, Category, Cart, Order, Address, Review, Wishlist, Coupon, InventoryTransaction, Newsletter)
- `server/services/orderService.js` (idempotent checkout, atomic stock decrement, server-side pricing) → `src/lib/services/order.ts`
- `server/services/analyticsService.js` → `src/lib/services/analytics.ts`
- `server/controllers/*` + `routes/*` → Next.js Route Handlers in `src/app/api/**/route.ts`
- `server/validators/schemas.js` (Zod) → reuse as-is in TS
- `client/src/admin/*` and `client/src/pages/*` → rebuilt as Next.js pages with the new design (Section 5)

Keep the working features: guest+auth cart, coupons, wishlist, reviews, inventory audit trail, analytics dashboard, order status flow.

---

## 1. ROLES & PAGES

**Customer:** browse fruits by category, search, product details, cart, register/login, checkout (COD), order tracking, cancel, **return request**, saved addresses, wishlist, profile.

**Admin (single owner):** dashboard, categories (CRUD, **custom types**), products, inventory, orders, returns, customers, coupons, **delivery settings**, audit log.

### Category management (admin)
- Admin can create / edit / disable / reorder **any** category type (Seasonal, Exotic, Citrus, Dry Fruits, Gift Boxes, Juices — anything custom).
- Fields: name, slug (auto), image, description, sortOrder, isActive, optional `unitType` default (kg / dozen / piece / box).
- Cannot delete a category that has products (offer "disable" or "move products").

---

## 2. SECURE ADMIN ACCESS (MOST IMPORTANT)

### 2.1 Hidden admin login URL
- Admin login is **NOT** `/login` and **NOT** `/admin/login`.
- Path comes from env: `ADMIN_LOGIN_SLUG` (random, ≥ 24 chars, e.g. `/ctrl-x7k2m9q4w8p3z5v1b6n0`). Route: `src/app/(secret)/[slug]/page.tsx` — if `slug !== process.env.ADMIN_LOGIN_SLUG` → `notFound()`.
- **No link anywhere** in navbar/footer/sitemap. `robots.txt` disallow + `<meta name="robots" content="noindex,nofollow">`.
- `/admin/*` and `/api/admin/*`: if no valid admin session → return a **real 404 page** (rewrite in `middleware.ts`), never redirect to the login URL, never reveal that an admin area exists.
- Customer login page must **never** accept admin accounts (admin email on public `/login` → same generic "Invalid email or password").

### 2.2 Login flow = Password + Email OTP (both compulsory)
1. **Step 1:** admin enters email + password at the hidden URL.
   - Check `email` is in `ADMIN_EMAILS` env allow-list **and** `user.role === 'admin'`.
   - Verify password with bcrypt (cost 12). Always run a dummy bcrypt compare if user not found (timing safety).
   - On success: generate OTP, send email, set short-lived **pre-auth cookie** (`httpOnly; Secure; SameSite=Strict`, 5 min, signed with `jose`, contains userId + otpId, **no admin access**).
   - On failure: always same message "Invalid credentials".
2. **Step 2:** admin enters 6-digit OTP.
   - OTP: `crypto.randomInt(100000, 999999)`; store **only HMAC-SHA256 hash** (secret `OTP_PEPPER`) in `AdminOtp` collection.
   - Expiry **5 minutes** (Mongo TTL index), **max 5 wrong attempts** → OTP invalidated + 15-min lockout.
   - **One-time use**; delete on success. Resend allowed after 60 s, max 3 resends/hour.
   - Compare with `crypto.timingSafeEqual`.
3. **Session:** on OTP success issue admin session JWT (`jose`, HS256, `ADMIN_JWT_SECRET` separate from customer secret), cookie `__Host-admin_session; httpOnly; Secure; SameSite=Strict; Path=/`, expiry **8 hours**, with `jti` stored in `AdminSession` collection (so logout / "logout all devices" actually revokes it). Re-ask OTP for sensitive actions (change delivery settings, delete product, refund approve) if last OTP > 30 min — optional step-up.

### 2.3 Extra hardening
- Rate limit (Mongo-based counter, free): per IP + per email on login, OTP verify, resend. Lockout 15 min after 5 fails.
- Check admin session **inside every admin Route Handler/Server Action too**, not only in middleware (defense in depth — never rely on middleware alone).
- CSRF: SameSite=Strict + verify `Origin` header on every mutating admin request.
- Security headers in `next.config.ts`: CSP, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS.
- Admin account created **only via seed script** (`npm run seed:admin`) — no public admin registration, `role` is never accepted from request body.
- **Audit log** (`AuditLog` model): login success/fail, OTP fail, logout, product/price change, order status change, settings change, with IP + user-agent + time. Admin page to view it.
- Email alert to owner on: new-device login, 3+ failed OTPs, lockout.
- Passwords: min 12 chars for admin. Optional: allow admin to change password with OTP.

### 2.4 Email OTP also for customers (compulsory)
- **Register:** email verify OTP before account becomes active.
- **Forgot password:** OTP instead of link (same rules: hashed, 5 min, 5 attempts, resend cooldown).
- Reusable service: `src/lib/otp.ts` (`createOtp`, `verifyOtp`, purpose = `admin_login | register | reset_password`).

### 2.5 Email sending (free)
- Nodemailer with **Gmail SMTP + App Password** (or Resend free tier). Env: `SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM`.
- Clean branded HTML email template for OTP (big 6-digit code, "valid for 5 minutes", "if not you, ignore").
- In dev without SMTP: log OTP to console **only when `NODE_ENV=development`**.

---

## 3. DELIVERY RULES (ONE CITY + KM RADIUS, ADMIN-CONTROLLED)

Currently code has only flat ₹49 fee / free above ₹599. Replace with:

**`DeliverySettings` model (single document, admin editable):**
`serviceCity`, `storeLat`, `storeLng`, `maxRadiusKm`, `allowedPincodes[]` (optional allow-list), `deliveryFee`, `freeDeliveryAbove`, `minOrderAmount`, `deliverySlots[]` (e.g. "8–11 AM", "5–8 PM"), `isDeliveryOpen` (master on/off), `closedMessage`.

**Customer side:**
- Address form: city (locked to serviceCity), pincode, area, and **pin on map** (Leaflet + OpenStreetMap, free, no API key) or "Use my location".
- Live check on checkout: "Delivery available ✅ (3.2 km)" or "Sorry, we deliver only within X km of <area>, <city>".

**Server-side (authoritative, never trust client):**
- Haversine distance(store, address) ≤ `maxRadiusKm`, city matches, pincode in allow-list if list is set, `subtotal ≥ minOrderAmount`, `isDeliveryOpen`.
- Reject order with clear error otherwise. Store `distanceKm` and chosen slot on the Order.

**Admin page "Delivery Settings":** map to pick store location, radius slider (km), pincode chips, fee, free-above, min order, slots, open/close toggle.

---

## 4. ORDERS, COD & RETURNS

- Payment method: `COD` only. Payment status: `pending → paid` (admin marks **Collected** on delivery).
- Order flow: `pending → confirmed → packed → out_for_delivery → delivered / cancelled`. Customer can cancel until `confirmed` (stock auto-restored — already implemented).
- **Return request (new):**
  - Fresh fruit rule: customer can request return/replacement within **`returnWindowHours`** (admin setting, default 24h) after `delivered`.
  - Form: select items + qty, reason (damaged / rotten / wrong item / quality / missing), **photo upload (required for damaged/rotten)**, note.
  - Statuses: `requested → approved / rejected → pickup_scheduled → refunded / replaced`.
  - Because COD: refund = manual (cash / UPI) → admin marks refund method + reference. Or "store credit / replacement".
  - Spoiled items are **not restocked**; good items optional restock (admin toggle) → writes `InventoryTransaction` type `return`.
  - Email + in-app status updates to customer.
- Admin "Returns" page: list, filter, view photos, approve/reject with reason.

---

## 5. REDESIGN (PREMIUM, FRESH, ANIMATED)

**Reference sites (open them and study the layout/motion patterns):**
- https://www.motionsites.ai/ — restaurant & food templates → hero layout, big imagery, section rhythm, scroll storytelling
- https://www.reactbits.dev/ — animated components (copy the **Tailwind + TS** variants)
- https://21st.dev/ — navbar, cards, forms, tables, dialogs, sidebars

**Design direction**
- Feel: fresh orchard, organic, premium but friendly. Palette: deep green `#245C3A`, leaf `#4C9A5F`, cream `#F8F8F0`, mango accent `#FFB020`, berry accent `#D6336C`. Rounded-2xl, soft shadows, generous whitespace. Fonts: *Fraunces* (headings) + *DM Sans* (body).
- Dark mode optional; mobile-first (most customers are on phones), 60 fps, no layout shift.

**Storefront**
- **Hero:** full-bleed fruit imagery/video loop, animated headline (React Bits `SplitText` / `BlurText`), CTA "Order Fresh Today", "Delivering in <city> within X km" badge.
- **Marquee** of fruit names/benefits (`ScrollVelocity`-style), **category cards** with hover tilt (`TiltedCard`/`SpotlightCard`), **best sellers** carousel, seasonal section, promo banner, testimonials, `CountUp` stats (happy customers, km, fruits), newsletter.
- **Product card:** big image, discount badge, unit selector (500g / 1kg), quick add-to-cart with `Magnet` button + toast, wishlist heart.
- **Navbar:** sticky glass navbar, cart drawer (slide-in), search with live suggestions, pincode/serviceability chip.
- **Product page:** gallery with zoom, nutrition highlights, reviews, related fruits, sticky mobile "Add to cart" bar.
- **Checkout:** 3-step (Address → Slot → Review), COD badge, delivery-radius check inline.
- Skeleton loaders, empty states, 404 page — all on-brand.

**Admin UI (21st.dev style):** collapsible sidebar, KPI cards with `CountUp`, Recharts charts, data tables (search/filter/sort/pagination), dialogs, toasts. Clean and fast — animation light here.

**Performance/SEO:** `next/image`, ISR for product/category pages, metadata + OpenGraph, sitemap (exclude admin), Lighthouse ≥ 90 mobile.

---

## 6. DATA & ENV

**Env (`.env.local`, never commit):**
```
MONGODB_URI=            # Atlas M0 connection string
JWT_SECRET=             # customer sessions
ADMIN_JWT_SECRET=       # different from above
OTP_PEPPER=
ADMIN_LOGIN_SLUG=       # random 24+ chars
ADMIN_EMAILS=owner@example.com
SMTP_HOST= SMTP_PORT= SMTP_USER= SMTP_PASS= EMAIL_FROM=
CLOUDINARY_CLOUD_NAME= CLOUDINARY_API_KEY= CLOUDINARY_API_SECRET=
NEXT_PUBLIC_SITE_URL=
```
- Mongoose connection cached globally (serverless-safe).
- Indexes: TTL on `AdminOtp.expiresAt`, unique `User.email`, `Product.slug`, `Order.orderNumber`, geo not required (Haversine in code).
- Seed script: categories (Seasonal, Citrus, Exotic, Berries, Dry Fruits, Gift Boxes), ~20 sample fruits with images, delivery settings, admin user.

---

## 7. DELIVERY ORDER OF WORK (do phase by phase, test each)

1. **Phase 1:** Next.js scaffold, Tailwind/shadcn, Mongoose connection, port models + Zod schemas.
2. **Phase 2:** Customer auth with email OTP (register, login, forgot password).
3. **Phase 3:** Hidden admin login + password + OTP + sessions + audit log + middleware/404 behaviour.
4. **Phase 4:** Catalog APIs + admin category/product/inventory CRUD.
5. **Phase 5:** Cart, delivery settings + radius validation, COD checkout, orders.
6. **Phase 6:** Returns flow + admin returns page + emails.
7. **Phase 7:** Full redesign (storefront + admin) with React Bits / 21st.dev components.
8. **Phase 8:** Security review, tests, README, Vercel deploy guide.

After each phase: list files changed + how to test. Keep answers short; don't ask unnecessary questions — pick the best option and proceed.

---

## 8. ACCEPTANCE CHECKLIST

- [ ] Opening `/admin` or `/admin/login` while logged out shows **404**
- [ ] Hidden login URL works only with exact slug; wrong slug = 404
- [ ] Correct password but no/wrong OTP = **no access**
- [ ] OTP expires in 5 min, locks after 5 wrong tries, single use, stored hashed
- [ ] Non-whitelisted email can never get admin access, even with role tampering
- [ ] All `/api/admin/*` routes reject without valid admin session (tested without middleware)
- [ ] Order outside radius/city is rejected **by the server**
- [ ] Admin can change radius/fee/slots and it applies instantly
- [ ] Admin can create a brand-new category type and add products to it
- [ ] COD order → delivered → customer can raise return with photo → admin approves → refund recorded
- [ ] Stock never goes negative; duplicate order click creates one order
- [ ] Lighthouse mobile ≥ 90; fully responsive; no secrets in repo
