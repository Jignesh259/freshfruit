"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, KeyRound } from "lucide-react";

export function SecretLoginForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/secret-auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      setInfo("A 6-digit verification code has been sent to your admin email.");
      setStep("otp");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function handleOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/secret-auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid code");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || "/admin");
    } catch {
      setError("Network error");
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setInfo("");
    const res = await fetch("/api/secret-auth/resend-otp", { method: "POST" });
    const data = await res.json();
    if (res.ok) setInfo(data.message || "Code resent.");
    else setError(data.error || "Could not resend");
  }

  return (
    <div className="min-h-screen bg-[#17281E] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#245C3A] text-[#FFB020] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#17281E]">Owner Console</h1>
            <p className="text-xs text-[#17281E]/60">Two-factor verification required</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-[#D6336C]/10 border border-[#D6336C]/25 px-4 py-2.5 text-xs font-medium text-[#D6336C]">
            {error}
          </div>
        )}
        {info && (
          <div className="rounded-xl bg-[#4C9A5F]/15 border border-[#4C9A5F]/30 px-4 py-2.5 text-xs font-medium text-[#245C3A]">
            {info}
          </div>
        )}

        {step === "credentials" ? (
          <form onSubmit={handleCredentials} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">Admin Email</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">Password</label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#245C3A] py-3 text-sm font-bold text-white hover:bg-[#1d4b2f]"
            >
              {loading ? "Verifying..." : "Continue to OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtp} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">6-Digit Email OTP</label>
              <div className="relative mt-1">
                <KeyRound className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-3 text-center text-lg font-bold tracking-[0.4em]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#245C3A] py-3 text-sm font-bold text-white hover:bg-[#1d4b2f]"
            >
              {loading ? "Signing In..." : "Verify & Enter Console"}
            </button>
            <button
              type="button"
              onClick={handleResend}
              className="w-full text-xs font-semibold text-[#245C3A] hover:underline"
            >
              Resend Verification Code
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
