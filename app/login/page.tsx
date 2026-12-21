"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Leaf, Mail, Lock, User as UserIcon, Phone, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { sanitizeNameInput, sanitizePasswordInput, sanitizePhoneInput } from "@/lib/inputRules";

type Mode = "login" | "register" | "verify_email" | "forgot" | "reset";

export default function CustomerAuthPage() {
  const router = useRouter();
  const fetchMe = useStore((s) => s.fetchMe);
  const fetchCart = useStore((s) => s.fetchCart);
  const pushToast = useStore((s) => s.pushToast);

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.needsVerification) {
            setMode("verify_email");
            pushToast({ title: "Verify email", description: data.error, tone: "info" });
          } else {
            setError(data.error || "Login failed");
          }
          setLoading(false);
          return;
        }
        await fetchMe();
        await fetchCart();
        pushToast({ title: "Welcome back!", tone: "success" });
        router.push("/");
      } else if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Registration failed");
          setLoading(false);
          return;
        }
        pushToast({ title: "OTP sent", description: "Check your email (or dev console) for the 6-digit code.", tone: "info" });
        setMode("verify_email");
      } else if (mode === "verify_email") {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Invalid code");
          setLoading(false);
          return;
        }
        await fetchMe();
        await fetchCart();
        pushToast({ title: "Account verified!", tone: "success" });
        router.push("/");
      } else if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Request failed");
          setLoading(false);
          return;
        }
        pushToast({ title: "Code sent", description: data.message, tone: "info" });
        setMode("reset");
      } else if (mode === "reset") {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Reset failed");
          setLoading(false);
          return;
        }
        pushToast({ title: "Password updated!", description: "Sign in with your new password.", tone: "success" });
        setPassword("");
        setCode("");
        setMode("login");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F8F0] flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="flex items-center gap-2 mb-8">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#245C3A]">
          <Leaf className="w-5 h-5 text-[#FFB020]" />
        </span>
        <span className="font-display text-2xl font-bold text-[#245C3A]">FreshFruit</span>
      </Link>

      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border border-[#245C3A]/10">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-[#17281E]">
            {mode === "login" && "Welcome back"}
            {mode === "register" && "Create your account"}
            {mode === "verify_email" && "Verify your email"}
            {mode === "forgot" && "Reset your password"}
            {mode === "reset" && "Enter reset code"}
          </h1>
          <p className="text-sm text-[#17281E]/60 mt-1">
            {mode === "verify_email"
              ? `We sent a 6-digit code to ${email}`
              : "Order farm-fresh fruits with Cash on Delivery."}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-[#D6336C]/10 border border-[#D6336C]/25 px-4 py-2.5 text-xs font-medium text-[#D6336C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="text-xs font-semibold text-[#17281E]/70">Full Name</label>
                <div className="relative mt-1">
                  <UserIcon className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={75}
                    value={name}
                    onChange={(e) => setName(sanitizeNameInput(e.target.value))}
                    placeholder="Aarav Patel"
                    className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17281E]/70">Mobile (Optional, 10 digits)</label>
                <div className="relative mt-1">
                  <Phone className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    maxLength={10}
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {mode !== "verify_email" && (
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">Email Address</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {(mode === "verify_email" || mode === "reset") && (
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">6-Digit OTP Code</label>
              <input
                type="text"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="mt-1 w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] px-4 py-2.5 text-center text-lg font-bold tracking-[0.4em]"
              />
            </div>
          )}

          {(mode === "login" || mode === "register" || mode === "reset") && (
            <div>
              <label className="text-xs font-semibold text-[#17281E]/70">
                {mode === "reset" ? "New Password" : "Password"}
              </label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-[#245C3A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={16}
                  value={password}
                  onChange={(e) => setPassword(sanitizePasswordInput(e.target.value))}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#245C3A]/15 bg-[#F8F8F0] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-[#245C3A] py-3 text-sm font-bold text-white hover:bg-[#1d4b2f] transition-colors"
          >
            <span>
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : mode === "register"
                ? "Send Verification Code"
                : mode === "verify_email"
                ? "Verify & Continue"
                : mode === "forgot"
                ? "Send Reset Code"
                : "Update Password"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#245C3A]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#17281E]/70">
          {mode === "login" ? (
            <>
              <button onClick={() => setMode("register")} className="font-semibold text-[#245C3A] hover:underline">
                Create an account
              </button>
              <button onClick={() => setMode("forgot")} className="hover:underline">
                Forgot password?
              </button>
            </>
          ) : (
            <button onClick={() => setMode("login")} className="font-semibold text-[#245C3A] hover:underline">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
