"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MapPin, CheckCircle2, AlertTriangle, Banknote, Clock, Navigation, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/utils";
import { sanitizeNameInput, sanitizePhoneInput, sanitizeTextInput } from "@/lib/inputRules";

interface DeliveryConfig {
  serviceCity: string;
  store: { lat: number; lng: number; address?: string };
  maxRadiusKm: number;
  deliveryFee: number;
  freeDeliveryAbove: number;
  minOrderAmount: number;
  slots: { label: string; startHour: number; endHour: number }[];
  isDeliveryOpen: boolean;
  closedMessage?: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, user, authLoaded, fetchCart, pushToast } = useStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [config, setConfig] = useState<DeliveryConfig | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [area, setArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pincode, setPincode] = useState("396001");
  const [lat, setLat] = useState<number>(20.5992);
  const [lng, setLng] = useState<number>(72.9342);

  const [serviceStatus, setServiceStatus] = useState<{
    checked: boolean;
    serviceable: boolean;
    distanceKm?: number;
    deliveryFee?: number;
    reason?: string;
  }>({ checked: false, serviceable: false });

  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotLabel, setSlotLabel] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : `idem-${Date.now()}`
  );

  useEffect(() => {
    fetch("/api/delivery/check")
      .then((r) => r.json())
      .then((d: DeliveryConfig) => {
        setConfig(d);
        if (d.store) {
          setLat(d.store.lat);
          setLng(d.store.lng);
        }
        if (d.slots?.[0]) setSlotLabel(d.slots[0].label);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      if (!fullName) setFullName(user.name || "");
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, fullName, phone]);

  async function verifyLocation(customLat = lat, customLng = lng) {
    if (!config) return;
    const res = await fetch("/api/delivery/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        city: config.serviceCity,
        pincode,
        lat: customLat,
        lng: customLng,
        subtotal,
      }),
    });
    const data = await res.json();
    setServiceStatus({
      checked: true,
      serviceable: Boolean(data.serviceable),
      distanceKm: data.distanceKm,
      deliveryFee: data.deliveryFee ?? config.deliveryFee,
      reason: data.reason,
    });
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      pushToast({ title: "GPS unavailable", description: "Enter coordinates manually.", tone: "error" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(5));
        const nextLng = Number(pos.coords.longitude.toFixed(5));
        setLat(nextLat);
        setLng(nextLng);
        verifyLocation(nextLat, nextLng);
      },
      () => {
        pushToast({ title: "Location denied", description: "Please allow location or adjust pin.", tone: "error" });
      }
    );
  }

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setDiscount(0);
      pushToast({ title: "Coupon invalid", description: data.error, tone: "error" });
      return;
    }
    setDiscount(data.discount || 0);
    pushToast({ title: `${data.code} applied!`, description: `Saved ${formatINR(data.discount)}`, tone: "success" });
  }

  async function handlePlaceOrder() {
    if (!config || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: {
            fullName,
            phone,
            line1,
            area,
            landmark,
            city: config.serviceCity,
            pincode,
            location: { lat, lng },
          },
          deliverySlot: { date: slotDate, label: slotLabel },
          couponCode: discount > 0 ? couponCode : "",
          notes,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({ title: "Order could not be placed", description: data.error, tone: "error" });
        setSubmitting(false);
        return;
      }
      await fetchCart();
      pushToast({
        title: "Order Confirmed!",
        description: `Order ${data.order.orderNumber} placed via Cash on Delivery.`,
        tone: "success",
      });
      router.push("/orders");
    } catch {
      pushToast({ title: "Network error", tone: "error" });
      setSubmitting(false);
    }
  }

  const deliveryFee =
    serviceStatus.checked && serviceStatus.serviceable
      ? serviceStatus.deliveryFee ?? 0
      : config && subtotal >= config.freeDeliveryAbove
      ? 0
      : config?.deliveryFee ?? 30;
  const totalAmount = Math.max(0, subtotal - discount + deliveryFee);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar serviceCity={config?.serviceCity} maxRadiusKm={config?.maxRadiusKm} />

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-display text-3xl font-bold text-[#17281E] mb-2">Checkout</h1>
        <p className="text-sm text-[#17281E]/65 mb-8">
          3-step local orchard checkout · Cash on Delivery only
        </p>

        {authLoaded && !user ? (
          <div className="rounded-3xl bg-white p-10 border border-[#245C3A]/10 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#17281E]">Sign in to complete your order</h2>
            <p className="text-sm text-[#17281E]/65 max-w-md mx-auto">
              Please sign in first. Your basket items are saved and will automatically merge when you sign in.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#245C3A] px-7 py-3 text-sm font-bold text-white"
            >
              Sign In / Register <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 border border-[#245C3A]/10 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#17281E]">Your basket is empty</h2>
            <Link
              href="/shop"
              className="inline-block rounded-full bg-[#245C3A] px-7 py-3 text-sm font-bold text-white"
            >
              Browse Fresh Fruits
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              {/* Step indicators */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                {[
                  { n: 1, label: "1. Address & Radius" },
                  { n: 2, label: "2. Delivery Slot" },
                  { n: 3, label: "3. Review COD" },
                ].map((s) => (
                  <button
                    key={s.n}
                    onClick={() => setStep(s.n as 1 | 2 | 3)}
                    className={`flex-1 rounded-full py-2 px-3 transition-colors ${
                      step === s.n
                        ? "bg-[#245C3A] text-white"
                        : "bg-white border border-[#245C3A]/15 text-[#17281E]/70"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {step === 1 && (
                <div className="rounded-3xl bg-white p-6 border border-[#245C3A]/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#17281E]">Delivery Address</h2>
                    <button
                      type="button"
                      onClick={handleUseGps}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#4C9A5F]/15 px-3 py-1.5 text-xs font-semibold text-[#245C3A] hover:bg-[#4C9A5F]/25"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Use My Location
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      placeholder="Full Name"
                      maxLength={75}
                      value={fullName}
                      onChange={(e) => setFullName(sanitizeNameInput(e.target.value))}
                      className="rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="10-digit Mobile (e.g. 9876543210)"
                      maxLength={10}
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                      className="rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <input
                    placeholder="House / Flat / Street (Line 1)"
                    maxLength={75}
                    value={line1}
                    onChange={(e) => setLine1(sanitizeTextInput(e.target.value))}
                    className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                  />
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      placeholder="Area / Locality"
                      maxLength={75}
                      value={area}
                      onChange={(e) => setArea(sanitizeTextInput(e.target.value))}
                      className="rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      value={config?.serviceCity || "Valsad"}
                      disabled
                      className="rounded-xl border border-[#245C3A]/15 bg-gray-100 px-3.5 py-2.5 text-sm text-[#17281E]/70"
                    />
                    <input
                      placeholder="Pincode (6 digits)"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => verifyLocation()}
                      className="inline-flex items-center gap-2 rounded-full border border-[#245C3A] px-4 py-2 text-xs font-bold text-[#245C3A] hover:bg-[#245C3A]/5"
                    >
                      <MapPin className="w-3.5 h-3.5" /> Check Delivery Availability
                    </button>
                  </div>

                  {serviceStatus.checked && (
                    <div
                      className={`rounded-2xl p-3.5 text-xs font-medium flex items-center gap-2 ${
                        serviceStatus.serviceable
                          ? "bg-[#4C9A5F]/15 text-[#245C3A]"
                          : "bg-[#D6336C]/10 text-[#D6336C]"
                      }`}
                    >
                      {serviceStatus.serviceable ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Delivery available ({serviceStatus.distanceKm} km from store)
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{serviceStatus.reason}</span>
                        </>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      await verifyLocation();
                      setStep(2);
                    }}
                    className="w-full rounded-full bg-[#245C3A] py-3 text-sm font-bold text-white hover:bg-[#1d4b2f]"
                  >
                    Continue to Delivery Slot
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="rounded-3xl bg-white p-6 border border-[#245C3A]/10 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#17281E]">Choose Delivery Slot</h2>
                  <div>
                    <label className="text-xs font-semibold text-[#17281E]/70">Delivery Date</label>
                    <input
                      type="date"
                      value={slotDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setSlotDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    {config?.slots.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setSlotLabel(s.label)}
                        className={`w-full flex items-center justify-between rounded-2xl p-4 border text-sm font-semibold transition-all ${
                          slotLabel === s.label
                            ? "border-[#245C3A] bg-[#245C3A]/5 text-[#245C3A]"
                            : "border-[#245C3A]/15 bg-white text-[#17281E]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#4C9A5F]" />
                          {s.label}
                        </span>
                        {slotLabel === s.label && <CheckCircle2 className="w-4 h-4 text-[#245C3A]" />}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="w-full rounded-full bg-[#245C3A] py-3 text-sm font-bold text-white"
                  >
                    Review Order
                  </button>
                </div>
              )}

              {step === 3 && (
                <div className="rounded-3xl bg-white p-6 border border-[#245C3A]/10 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#17281E]">Review &amp; Confirm</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/20 px-3 py-1 text-xs font-bold text-[#17281E]">
                      <Banknote className="w-4 h-4 text-[#245C3A]" /> Cash on Delivery
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F8F8F0] p-4 text-sm space-y-1">
                    <div className="font-semibold text-[#17281E]">
                      {fullName} · {phone}
                    </div>
                    <div className="text-[#17281E]/75">
                      {line1}, {area}, {config?.serviceCity} - {pincode}
                    </div>
                    <div className="text-xs text-[#4C9A5F] font-semibold pt-1">
                      Slot: {slotDate} · {slotLabel}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Delivery instructions (e.g. call on arrival, ring bell)..."
                    className="w-full rounded-2xl border border-[#245C3A]/15 bg-[#F8F8F0] p-3 text-sm"
                  />

                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                    className="w-full rounded-full bg-[#245C3A] py-3.5 text-sm font-bold text-white hover:bg-[#1d4b2f] shadow-lg disabled:opacity-60"
                  >
                    {submitting ? "Placing Order..." : `Place COD Order · ${formatINR(totalAmount)}`}
                  </button>
                </div>
              )}
            </div>

            {/* Summary Sidebar */}
            <aside className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#245C3A]/10 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#17281E]">Order Summary</h3>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {items.map((it) => (
                  <div key={`${it.productId}-${it.variantId}`} className="flex justify-between text-sm">
                    <span className="text-[#17281E]/80">
                      {it.name} ({it.variantLabel}) × {it.quantity}
                    </span>
                    <span className="font-semibold">{formatINR(it.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2 border-t border-[#245C3A]/10">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon (e.g. FRESH10)"
                  className="flex-1 rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-3 py-2 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-[#245C3A] px-4 py-2 text-xs font-bold text-white"
                >
                  Apply
                </button>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#245C3A]/10 text-sm">
                <div className="flex justify-between text-[#17281E]/70">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#4C9A5F] font-semibold">
                    <span>Coupon Discount</span>
                    <span>-{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#17281E]/70">
                  <span>Delivery Fee</span>
                  <span>{deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}</span>
                </div>
                <div className="flex justify-between font-display text-xl font-bold text-[#245C3A] pt-2 border-t border-[#245C3A]/10">
                  <span>Total (COD)</span>
                  <span>{formatINR(totalAmount)}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer serviceCity={config?.serviceCity} />
    </div>
  );
}
