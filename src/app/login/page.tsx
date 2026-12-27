"use client";

import { ArrowLeft, Eye, EyeOff, Lock, QrCode, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import { MagicCard, ShimmerButton } from "@/components/ui/magic-ui";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      router.push(data.redirectTo || "/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-transparent px-5 py-10">
      <div className="relative mx-auto w-full max-w-md">
        <BlurFade>
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm font-semibold text-[#5F665E] transition hover:text-[#1C211E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D46]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
            <ThemeToggle />
          </div>

          <MagicCard className="rounded-3xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="btn-tactile-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EAE4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#2F5D46]">
                    <ShieldCheck className="h-3 w-3" />
                    Owner &amp; Admin Portal
                  </span>
                  <h1 className="font-display mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#1C211E]">
                    Sign in to TableOS
                  </h1>
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs leading-[1.55] text-[#5F665E]">
              Access your restaurant dashboard, 2D floor map, paid sales
              Z-Report, or TableOS Super Admin console.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700"
                >
                  Work Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@restaurant.com"
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] py-2.5 pl-3.5 pr-10 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 cursor-pointer rounded-md p-0.5 text-zinc-500 transition hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <ShimmerButton
                type="submit"
                disabled={loading}
                className="w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-60"
              >
                {loading ? <ButtonSpinner /> : <Lock className="h-4 w-4" />}
                {loading ? "Signing in..." : "Sign In to Dashboard"}
              </ShimmerButton>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4 text-xs text-zinc-500">
              <Link
                href="/register"
                className="cursor-pointer font-semibold text-[#C2410C] hover:underline"
              >
                Register restaurant
              </Link>
              <Link
                href="/staff-login"
                className="cursor-pointer font-semibold text-zinc-700 hover:underline"
              >
                Staff PIN Login →
              </Link>
            </div>
          </MagicCard>
        </BlurFade>
      </div>
    </main>
  );
}
