"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";

interface ProductRow {
  _id: string;
  name: string;
  origin?: string;
  isActive: boolean;
  category?: { _id: string; name: string };
  variants: Array<{ _id: string; label: string; price: number; discountPrice?: number; stock: number }>;
}

export default function AdminProductsPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Array<{ _id: string; name: string }>>([]);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [origin, setOrigin] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [variantLabel, setVariantLabel] = useState("1 kg");
  const [price, setPrice] = useState(200);
  const [discountPrice, setDiscountPrice] = useState(179);
  const [stock, setStock] = useState(30);

  async function load() {
    const [pRes, cRes] = await Promise.all([
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" }),
    ]);
    if (pRes.ok) setProducts((await pRes.json()).products || []);
    if (cRes.ok) {
      const cats = (await cRes.json()).categories || [];
      setCategories(cats);
      if (!category && cats[0]) setCategory(cats[0]._id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        origin,
        images: imageUrl ? [{ url: imageUrl }] : [],
        variants: [{ label: variantLabel, price, discountPrice, stock, lowStockThreshold: 5 }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: "Error", description: data.error, tone: "error" });
      return;
    }
    setName("");
    setOrigin("");
    setImageUrl("");
    pushToast({ title: "Product created", tone: "success" });
    load();
  }

  async function adjustStock(prod: ProductRow, variantId: string, newStock: number) {
    const updatedVariants = prod.variants.map((v) =>
      v._id === variantId ? { ...v, stock: Math.max(0, newStock) } : v
    );
    const res = await fetch(`/api/admin/products/${prod._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variants: updatedVariants }),
    });
    if (res.ok) {
      pushToast({ title: "Stock updated", tone: "success" });
      load();
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">Products &amp; Inventory</h1>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="text-xs font-semibold">Fruit Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ratnagiri Alphonso"
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold">Origin</label>
          <input
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Valsad, Gujarat"
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Image URL</label>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Pack Label</label>
          <input
            value={variantLabel}
            onChange={(e) => setVariantLabel(e.target.value)}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">MRP (₹)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Selling Price (₹)</label>
          <input
            type="number"
            value={discountPrice}
            onChange={(e) => setDiscountPrice(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs font-semibold">Stock</label>
            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="self-end inline-flex items-center gap-1 rounded-xl bg-[#245C3A] px-4 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Variants &amp; Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-semibold">{p.name}</td>
                <td className="px-4 py-3 text-xs">{p.category?.name}</td>
                <td className="px-4 py-3 space-y-1.5">
                  {p.variants.map((v) => (
                    <div key={v._id} className="flex items-center gap-3 text-xs">
                      <span className="w-28 font-medium">{v.label}</span>
                      <span className="w-20 font-bold text-[#245C3A]">
                        {formatINR(v.discountPrice || v.price)}
                      </span>
                      <span className="w-20">Stock: {v.stock}</span>
                      <button
                        onClick={() => adjustStock(p, v._id, v.stock + 5)}
                        className="rounded-full bg-[#4C9A5F]/15 px-2.5 py-0.5 font-bold text-[#245C3A]"
                      >
                        +5
                      </button>
                      <button
                        onClick={() => adjustStock(p, v._id, v.stock - 1)}
                        className="rounded-full bg-[#D6336C]/15 px-2.5 py-0.5 font-bold text-[#D6336C]"
                      >
                        -1
                      </button>
                    </div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
