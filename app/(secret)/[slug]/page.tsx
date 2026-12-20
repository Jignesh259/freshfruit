import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SecretLoginForm } from "@/components/admin/SecretLoginForm";
import { LocalCityLanding, formatCityName } from "@/components/seo/LocalCityLanding";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (slug.startsWith("fruit-delivery-") && slug.length > "fruit-delivery-".length) {
    const city = slug.slice("fruit-delivery-".length);
    const cityName = formatCityName(city);
    const title = `Fresh Fruits Delivery in ${cityName} | Cash on Delivery`;
    const description = `Order carbide-free mangoes, apples, berries & gift boxes online in ${cityName}. Same-day home delivery within ${cityName} with Cash on Delivery.`;
    return {
      title,
      description,
      alternates: { canonical: `/${slug}` },
      openGraph: { title, description, url: `/${slug}` },
    };
  }

  return {
    title: "Access",
    robots: { index: false, follow: false },
  };
}

export default async function DynamicSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const expected = process.env.ADMIN_LOGIN_SLUG;

  if (expected && slug === expected) {
    return <SecretLoginForm slug={slug} />;
  }

  if (slug.startsWith("fruit-delivery-") && slug.length > "fruit-delivery-".length) {
    const city = slug.slice("fruit-delivery-".length);
    return <LocalCityLanding city={city} />;
  }

  notFound();
}
