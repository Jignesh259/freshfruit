import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BLOG_POSTS } from "@/lib/blog";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";

export const metadata: Metadata = {
  title: "Orchard Journal & Fruit Guides",
  description: "Seasonal fruit guides, mango ripening tips, and healthy gifting ideas from FreshFruit.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#17281E]">
          Orchard Journal
        </h1>
        <p className="text-sm text-[#17281E]/65 mt-2 mb-10">
          Tips on choosing naturally ripened fruits, seasonal nutrition, and orchard gifting.
        </p>

        <div className="grid md:grid-cols-3 gap-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group rounded-3xl bg-white border border-[#245C3A]/10 overflow-hidden shadow-xs hover:shadow-lg transition-shadow flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#F8F8F0]">
                <Image src={post.image} alt={post.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs font-semibold text-[#4C9A5F]">
                  {post.publishedAt} · {post.readTime}
                </div>
                <h2 className="font-display text-lg font-bold text-[#17281E] mt-1 group-hover:text-[#245C3A]">
                  {post.title}
                </h2>
                <p className="text-sm text-[#17281E]/70 mt-2 line-clamp-3">{post.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
