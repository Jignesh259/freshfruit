"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  unitType: string;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export default function AdminCategoriesPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [unitType, setUnitType] = useState("kg");
  const [sortOrder, setSortOrder] = useState(0);

  async function load() {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, imageUrl, unitType, sortOrder, isActive: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: "Error", description: data.error, tone: "error" });
      return;
    }
    setName("");
    setDescription("");
    setImageUrl("");
    pushToast({ title: "Category created", tone: "success" });
    load();
  }

  async function toggleActive(cat: CategoryItem) {
    await fetch(`/api/admin/categories/${cat._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: "Cannot delete", description: data.error, tone: "error" });
      return;
    }
    pushToast({ title: "Category deleted", tone: "success" });
    load();
  }

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">Custom Categories</h1>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="text-xs font-semibold">Category Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cold-Pressed Juices"
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Default Unit</label>
          <select
            value={unitType}
            onChange={(e) => setUnitType(e.target.value)}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          >
            <option value="kg">kg</option>
            <option value="dozen">dozen</option>
            <option value="piece">piece</option>
            <option value="box">box</option>
            <option value="litre">litre</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold">Image URL</label>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Sort Order</label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#245C3A] px-4 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </form>

      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {categories.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold">{c.name}</td>
                <td className="px-4 py-3">{c.unitType}</td>
                <td className="px-4 py-3">{c.productCount}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleActive(c)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      c.isActive ? "bg-[#4C9A5F]/20 text-[#245C3A]" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Disabled"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(c._id)}
                    className="text-[#D6336C] hover:opacity-75 p-1"
                    title="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
