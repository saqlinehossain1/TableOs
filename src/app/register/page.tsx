"use client";

import { ArrowLeft, Eye, EyeOff, QrCode, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import { BorderBeamCard, ShimmerButton } from "@/components/ui/magic-ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { slugifyRestaurantName } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const [restaurantName, setRestaurantName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleNameChange(value: string) {
    setRestaurantName(value);
    if (!slugEdited) {
      setSlug(slugifyRestaurantName(value));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantName,
          slug,
          phone,
          address,
          ownerName,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete registration.");
        return;
      }

      router.push(data.redirectTo || "/pending-approval");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-transparent px-5 py-10">
      <div className="relative mx-auto w-full max-w-xl">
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

          <BorderBeamCard>
            <div className="p-6 sm:p-8">
              <div className="flex items-start gap-3.5">
                <div className="btn-tactile-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EAE4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#2F5D46]">
                    <Sparkles className="h-3 w-3" />
                    14-Day Free Trial · Self-Serve Setup
                  </span>
                  <h1 className="font-display mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#1C211E]">
                    Register Your Restaurant
                  </h1>
                  <p className="mt-1 text-xs leading-[1.55] text-[#5F665E]">
                    Submit your restaurant details for quick Super Admin
                    approval and unlock your TableOS workspace.
                  </p>
                </div>
              </div>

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
                    htmlFor="reg-name"
                    className="mb-1.5 block text-xs font-semibold text-zinc-700"
                  >
                    Restaurant Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Spice Garden Dhaka"
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-slug"
                    className="mb-1.5 block text-xs font-semibold text-zinc-700"
                  >
                    Restaurant URL Code (Slug)
                  </label>
                  <div className="flex items-center rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 focus-within:border-[#EA580C] focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-100">
                    <span className="font-mono text-xs tabular-nums text-zinc-400">
                      tableos/m/
                    </span>
                    <input
                      id="reg-slug"
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugEdited(true);
                        setSlug(e.target.value.toLowerCase());
                      }}
                      placeholder="spice-garden"
                      className="w-full bg-transparent py-2.5 pl-1 font-mono text-sm tabular-nums text-zinc-900 outline-none"
                    />
                  </div>
                  <p className="mt-1 text-[11px] leading-[1.5] text-zinc-500">
                    Used on table QR links and your waiters&apos; &amp;
                    kitchen&apos;s PIN login screen.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="mb-1.5 block text-xs font-semibold text-zinc-700"
                    >
                      Phone Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-owner"
                      className="mb-1.5 block text-xs font-semibold text-zinc-700"
                    >
                      Owner Full Name
                    </label>
                    <input
                      id="reg-owner"
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Rahim Uddin"
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-address"
                    className="mb-1.5 block text-xs font-semibold text-zinc-700"
                  >
                    Restaurant Address
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House 12, Road 4, Banani, Dhaka"
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="mb-1.5 block text-xs font-semibold text-zinc-700"
                    >
                      Owner Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="mb-1.5 block text-xs font-semibold text-zinc-700"
                    >
                      Password (min 8 chars)
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] py-2.5 pl-3.5 pr-10 text-sm text-zinc-900 outline-none transition focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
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
                </div>

                <ShimmerButton
                  type="submit"
                  disabled={submitting}
                  className="mt-2 w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-60"
                >
                  {submitting && <ButtonSpinner />}
                  {submitting
                    ? "Submitting application..."
                    : "Submit for Approval"}
                </ShimmerButton>
              </form>

              <p className="mt-5 border-t border-zinc-100 pt-4 text-center text-xs text-zinc-500">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="cursor-pointer font-semibold text-[#C2410C] hover:underline"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </BorderBeamCard>
        </BlurFade>
      </div>
    </main>
  );
}
