import { ImageResponse } from "next/og";
import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";

export const alt = "FreshFruit product";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const city = process.env.SEED_CITY || "Valsad";

  let name = "Fresh Orchard Fruit";
  let price = 0;
  let imageUrl = "";

  try {
    await dbConnect();
    const p = await Product.findOne({ slug, isActive: true }).lean();
    if (p) {
      name = p.name;
      const v = p.variants?.[0];
      price = v?.discountPrice && v.discountPrice < v.price ? v.discountPrice : v?.price || 0;
      imageUrl = p.images?.[0]?.url || "";
    }
  } catch {
    // fallback
  }

  let safeImageSrc = "";
  if (imageUrl) {
    try {
      const resp = await fetch(imageUrl, { signal: AbortSignal.timeout(3500) });
      if (resp.ok) {
        const buf = Buffer.from(await resp.arrayBuffer());
        const mime = resp.headers.get("content-type") || "image/jpeg";
        safeImageSrc = `data:${mime};base64,${buf.toString("base64")}`;
      }
    } catch {
      safeImageSrc = "";
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#F8F8F0",
        }}
      >
        {safeImageSrc ? (
          <img
            src={safeImageSrc}
            width={580}
            height={630}
            alt={name}
            style={{ objectFit: "cover" }}
          />
        ) : (
          <div style={{ width: 580, height: 630, background: "#245C3A" }} />
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: 52,
            flex: 1,
            color: "#245C3A",
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, color: "#4C9A5F" }}>
            FreshFruit • {city}
          </div>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.1, marginTop: 12 }}>
            {name}
          </div>
          {price > 0 && (
            <div style={{ fontSize: 54, fontWeight: 800, color: "#FFB020", marginTop: 20 }}>
              ₹{price}
            </div>
          )}
          <div style={{ fontSize: 24, marginTop: 28, color: "#17281E" }}>
            Cash on Delivery ✓  •  Carbide-Free ✓
          </div>
        </div>
      </div>
    ),
    size
  );
}
