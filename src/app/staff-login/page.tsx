"use client";

import { ArrowLeft, Delete, KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import { MagicCard, ShimmerButton } from "@/components/ui/magic-ui";

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function StaffLoginPage() {
  const router = useRouter();
  const [restaurantSlug, setRestaurantSlug] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function appendDigit(digit: string) {
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
      setError(null);
    }
  }

  function removeDigit() {
    setPin((prev) => prev.slice(0, -1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length !== 4) {
      setError("Please enter your 4-digit PIN.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/staff-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantSlug, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid restaurant code or PIN.");
        setPin("");
        return;
      }

      router.push(data.redirectTo || "/staff");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#FAF8F5] px-5 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[480px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#EA580C]/14 via-amber-300/12 to-emerald-400/10 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-sm">
        <BlurFade>
          <Link
            href="/"
            className="mb-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm font-semibold text-zinc-600 transition hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <MagicCard className="rounded-3xl p-6">
            <div className="flex items-start gap-3">
              <div className="btn-tactile-dark flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.03em] text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  Shift PIN Terminal
                </span>
                <h1 className="font-display mt-1 text-xl font-bold tracking-[-0.02em] text-zinc-900">
                  Waiter &amp; Kitchen PIN
                </h1>
              </div>
            </div>

            <p className="mt-2 text-xs leading-[1.55] text-zinc-500">
              Enter your restaurant code and 4-digit staff PIN to unlock your
              shift portal.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="staff-slug"
                  className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.03em] text-zinc-500"
                >
                  Restaurant Code
                </label>
                <input
                  id="staff-slug"
                  type="text"
                  required
                  value={restaurantSlug}
                  onChange={(e) => setRestaurantSlug(e.target.value.toLowerCase())}
                  placeholder="e.g. spice-garden"
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm font-semibold tabular-nums text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <span className="mb-2 block font-mono text-[11px] font-medium uppercase tracking-[0.03em] text-zinc-500">
                  4-Digit PIN
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`flex h-12 items-center justify-center rounded-xl border font-mono text-xl font-bold tabular-nums transition ${
                        pin[idx]
                          ? "border-orange-400 bg-[#FFF7ED] text-[#C2410C] shadow-2xs"
                          : "border-zinc-200 bg-[#FAF8F5] text-zinc-900"
                      }`}
                    >
                      {pin[idx] ? "•" : ""}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                {KEYPAD.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => appendDigit(digit)}
                    className="btn-tactile-outline h-12 cursor-pointer rounded-xl font-mono text-base font-bold tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPin("")}
                  className="btn-tactile-outline h-12 cursor-pointer rounded-xl text-xs font-semibold tracking-[0.02em] text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => appendDigit("0")}
                  className="btn-tactile-outline h-12 cursor-pointer rounded-xl font-mono text-base font-bold tabular-nums text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={removeDigit}
                  aria-label="Backspace"
                  className="btn-tactile-outline flex h-12 cursor-pointer items-center justify-center rounded-xl text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  <Delete className="h-4 w-4" />
                </button>
              </div>

              <ShimmerButton
                type="submit"
                disabled={loading || pin.length !== 4 || !restaurantSlug}
                className="w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-50"
              >
                {loading && <ButtonSpinner />}
                {loading ? "Verifying PIN..." : "Unlock Portal"}
              </ShimmerButton>
            </form>

            <p className="mt-5 border-t border-zinc-100 pt-4 text-center text-xs text-zinc-500">
              Restaurant owner?{" "}
              <Link
                href="/login"
                className="cursor-pointer font-semibold text-[#C2410C] hover:underline"
              >
                Email Sign In →
              </Link>
            </p>
          </MagicCard>
        </BlurFade>
      </div>
    </main>
  );
}
