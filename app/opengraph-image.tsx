import { ImageResponse } from "next/og";

export const alt = "FreshFruit – Orchard-Fresh Fruits Delivered Daily";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const city = process.env.SEED_CITY || "Valsad";

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #17281E 0%, #245C3A 100%)",
          color: "#F8F8F0",
          padding: 64,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 28,
            fontWeight: 700,
            color: "#FFB020",
          }}
        >
          FreshFruit • {city}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.08 }}>
            Orchard-Fresh Fruits Delivered Today.
          </div>
          <div style={{ fontSize: 30, color: "#D6E5D8" }}>
            Seasonal Mangoes, Berries, Citrus &amp; Gift Boxes • Cash on Delivery
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 24,
            fontSize: 24,
            color: "#FFB020",
            fontWeight: 600,
          }}
        >
          <span>100% Carbide-Free</span>
          <span>•</span>
          <span>Same-Day Local Delivery</span>
          <span>•</span>
          <span>24h Return Guarantee</span>
        </div>
      </div>
    ),
    size
  );
}
