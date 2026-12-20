import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/store/StoreProvider";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const CITY = process.env.SEED_CITY || "Valsad";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: `FreshFruit – Fresh Fruits Online in ${CITY} | COD & Home Delivery`,
    template: "%s | FreshFruit",
  },
  description: `Order farm-fresh fruits online in ${CITY}. Cash on Delivery, same-day home delivery within your area. Seasonal, exotic & dry fruits at best price.`,
  keywords: [
    `fruits delivery ${CITY}`,
    `online fruit shop ${CITY}`,
    "fresh fruits online",
    "COD fruits",
    "seasonal fruits",
  ],
  applicationName: "FreshFruit",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "FreshFruit",
    locale: "en_IN",
    url: SITE,
    title: `FreshFruit – Fresh Fruits Online in ${CITY}`,
    description: `Farm-fresh fruits delivered to your door in ${CITY}. Pay on delivery.`,
  },
  twitter: {
    card: "summary_large_image",
    title: `FreshFruit – Fresh Fruits Online in ${CITY}`,
    description: `Farm-fresh fruits delivered to your door in ${CITY}. Pay on delivery.`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_VERIFICATION ? { "msvalidate.01": process.env.BING_VERIFICATION } : undefined,
  },
  formatDetection: { telephone: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F8F0] text-[#17281E]">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
