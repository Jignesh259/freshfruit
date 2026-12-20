"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "@/lib/store";

interface SlotItem {
  label: string;
  startHour: number;
  endHour: number;
  isActive: boolean;
}

export default function AdminDeliveryPage() {
  const pushToast = useStore((s) => s.pushToast);
  const [serviceCity, setServiceCity] = useState("Valsad");
  const [lat, setLat] = useState(20.5992);
  const [lng, setLng] = useState(72.9342);
  const [storeAddress, setStoreAddress] = useState("");
  const [maxRadiusKm, setMaxRadiusKm] = useState(5);
  const [pincodesStr, setPincodesStr] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(30);
  const [freeDeliveryAbove, setFreeDeliveryAbove] = useState(500);
  const [minOrderAmount, setMinOrderAmount] = useState(99);
  const [returnWindowHours, setReturnWindowHours] = useState(24);
  const [isDeliveryOpen, setIsDeliveryOpen] = useState(true);
  const [closedMessage, setClosedMessage] = useState("");
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/delivery", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const s = d.settings;
        if (!s) return;
        setServiceCity(s.serviceCity);
        setLat(s.store?.lat || 20.5992);
        setLng(s.store?.lng || 72.9342);
        setStoreAddress(s.store?.address || "");
        setMaxRadiusKm(s.maxRadiusKm);
        setPincodesStr((s.allowedPincodes || []).join(", "));
        setDeliveryFee(s.deliveryFee);
        setFreeDeliveryAbove(s.freeDeliveryAbove);
        setMinOrderAmount(s.minOrderAmount);
        setReturnWindowHours(s.returnWindowHours || 24);
        setIsDeliveryOpen(s.isDeliveryOpen);
        setClosedMessage(s.closedMessage || "");
        setSlots(s.slots || []);
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const allowedPincodes = pincodesStr
      .split(",")
      .map((x) => x.trim())
      .filter((x) => /^\d{6}$/.test(x));

    const res = await fetch("/api/admin/delivery", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        serviceCity,
        store: { lat, lng, address: storeAddress },
        maxRadiusKm,
        allowedPincodes,
        deliveryFee,
        freeDeliveryAbove,
        minOrderAmount,
        returnWindowHours,
        isDeliveryOpen,
        closedMessage,
        slots,
      }),
    });
    setSaving(false);
    if (res.ok) {
      pushToast({ title: "Delivery rules saved!", tone: "success" });
    } else {
      const data = await res.json();
      pushToast({ title: "Save failed", description: data.error, tone: "error" });
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Delivery Rules &amp; Radius</h1>

      <form onSubmit={handleSave} className="rounded-2xl bg-white p-6 border border-[#245C3A]/10 space-y-5">
        <div className="flex items-center justify-between rounded-xl bg-[#F8F8F0] p-4">
          <div>
            <div className="font-semibold text-sm">Master Delivery Switch</div>
            <div className="text-xs text-[#17281E]/60">Pause new orders anytime</div>
          </div>
          <button
            type="button"
            onClick={() => setIsDeliveryOpen(!isDeliveryOpen)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold ${
              isDeliveryOpen ? "bg-[#4C9A5F] text-white" : "bg-[#D6336C] text-white"
            }`}
          >
            {isDeliveryOpen ? "OPEN" : "CLOSED"}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Service City</label>
            <input
              value={serviceCity}
              onChange={(e) => setServiceCity(e.target.value)}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Max Radius: {maxRadiusKm} km</label>
            <input
              type="range"
              min={1}
              max={30}
              step={0.5}
              value={maxRadiusKm}
              onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
              className="mt-3 w-full accent-[#245C3A]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Store Latitude</label>
            <input
              type="number"
              step="0.0001"
              value={lat}
              onChange={(e) => setLat(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Store Longitude</label>
            <input
              type="number"
              step="0.0001"
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-semibold">Delivery Fee (₹)</label>
            <input
              type="number"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Free Above (₹)</label>
            <input
              type="number"
              value={freeDeliveryAbove}
              onChange={(e) => setFreeDeliveryAbove(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Min Order (₹)</label>
            <input
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Return Window (h)</label>
            <input
              type="number"
              value={returnWindowHours}
              onChange={(e) => setReturnWindowHours(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Allowed Pincodes (comma-separated, optional)</label>
          <input
            value={pincodesStr}
            onChange={(e) => setPincodesStr(e.target.value)}
            placeholder="396001, 396002 (leave empty for radius-only)"
            className="mt-1 w-full rounded-xl border bg-[#F8F8F0] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#245C3A] px-6 py-3 text-sm font-bold text-white"
        >
          <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Delivery Rules"}
        </button>
      </form>
    </div>
  );
}
