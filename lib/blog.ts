export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
  image: string;
  content: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-spot-carbide-free-alphonso-mango",
    title: "How to Spot Carbide-Free Alphonso & Kesar Mangoes",
    excerpt:
      "Learn the 4 simple aroma, skin, and stem checks to make sure your seasonal mangoes are hay-ripened naturally.",
    publishedAt: "2026-04-10",
    readTime: "3 min read",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1200&q=80",
    content: [
      "Naturally ripened Valsad Alphonso and Gir Kesar mangoes carry a rich, floral fragrance near the stem end even before you cut them.",
      "Artificially ripened mangoes often look uniformly bright yellow on the outside while remaining sour or woody inside. Hay-ripened fruit shows a gradual green-to-saffron blush.",
      "At FreshFruit, every mango crate is sourced directly from orchard partners and ripened in breathable paddy straw boxes without calcium carbide.",
    ],
  },
  {
    slug: "summer-fruits-for-hydration-gujarat",
    title: "Top 6 Summer Fruits for Natural Hydration & Energy",
    excerpt:
      "Beat the Gujarat summer heat with vitamin-rich citrus, pomegranate arils, dragon fruit, and chilled berries.",
    publishedAt: "2026-05-02",
    readTime: "4 min read",
    image: "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=1200&q=80",
    content: [
      "During peak summer months, whole fruits replenish electrolytes, natural sugars, and antioxidants far better than packaged drinks.",
      "Sweet mosambi, Nagpur mandarins, and Bhagwa pomegranate support daily Vitamin C and iron intake while keeping meals light.",
      "Order morning or evening delivery slots so your fruits arrive cool and crisp right when your family needs them.",
    ],
  },
  {
    slug: "fruit-gift-box-ideas-festivals",
    title: "Thoughtful Orchard Gift Boxes for Festivals & Family Visits",
    excerpt:
      "Why curated fresh fruit and dry-fruit hampers are replacing heavy sweets for weddings, Diwali, and housewarmings.",
    publishedAt: "2026-06-15",
    readTime: "3 min read",
    image: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=80",
    content: [
      "A hand-packed orchard hamper featuring Kashmir apples, Zespri kiwis, Medjool dates, and California almonds is both memorable and wholesome.",
      "Every FreshFruit gift box is cushioned in eco-friendly bamboo or Kraft crates so delicate berries and mangoes stay bruise-free.",
    ],
  },
];
