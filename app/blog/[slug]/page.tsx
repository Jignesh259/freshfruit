import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { BLOG_POSTS } from "@/lib/blog";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return { title: "Not found", robots: { index: false } };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      images: [{ url: post.image }],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    image: [post.image],
    datePublished: post.publishedAt,
    author: { "@type": "Organization", name: "FreshFruit" },
    mainEntityOfPage: `${site}/blog/${post.slug}`,
  };

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={articleSchema} />
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/blog" className="text-xs font-semibold text-[#245C3A] hover:underline">
          ← Back to Orchard Journal
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E] mt-4">
          {post.title}
        </h1>
        <div className="text-xs text-[#17281E]/55 mt-2 mb-6">
          {post.publishedAt} · {post.readTime}
        </div>
        <div className="relative aspect-[16/9] rounded-3xl overflow-hidden mb-8">
          <Image src={post.image} alt={post.title} fill priority sizes="100vw" className="object-cover" />
        </div>
        <article className="space-y-4 text-base text-[#17281E]/85 leading-relaxed">
          {post.content.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </article>
      </main>
      <Footer />
    </div>
  );
}
