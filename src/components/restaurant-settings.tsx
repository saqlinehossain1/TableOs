"use client";

import { Eye, EyeOff, ImagePlus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";

const PRESET_ACCENT_COLORS = [
  { hex: "#2F5D46", label: "Botanical Green" },
  { hex: "#EA580C", label: "Terracotta Orange" },
  { hex: "#16A34A", label: "Emerald Green" },
  { hex: "#D97706", label: "Amber Gold" },
  { hex: "#4F46E5", label: "Indigo" },
];

export function RestaurantSettings({
  initialRestaurant,
}: {
  userName: string;
  initialRestaurant: AdminRestaurantInfo;
  supportSession?: { impersonatorName: string };
}) {
  const router = useRouter();
  const [restaurant, setRestaurant] = useState(initialRestaurant);
  const [restaurantCode, setRestaurantCode] = useState(initialRestaurant.slug);
  const [wifiSsid, setWifiSsid] = useState(initialRestaurant.wifiSsid || "");
  const [wifiPassword, setWifiPassword] = useState(
    initialRestaurant.wifiPassword || "",
  );
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    initialRestaurant.googleReviewUrl || "",
  );
  const [accentColor, setAccentColor] = useState(initialRestaurant.accentColor);
  const [logoUrl, setLogoUrl] = useState(initialRestaurant.logoUrl || "");
  const [vatPercent, setVatPercent] = useState(initialRestaurant.vatPercent);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    const cleanedSlug = restaurantCode
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    try {
      const res = await fetch("/api/admin/restaurant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: cleanedSlug,
          wifiSsid: wifiSsid || null,
          wifiPassword: wifiPassword || null,
          googleReviewUrl: googleReviewUrl || null,
          accentColor,
          logoUrl: logoUrl || null,
          vatPercent: Number(vatPercent) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsMsg({
          type: "error",
          text: data.error || "Could not update settings.",
        });
        return;
      }
      setRestaurant(data.restaurant);
      setRestaurantCode(data.restaurant.slug);
      setSettingsMsg({
        type: "success",
        text: "Restaurant settings saved and applied across your workspace.",
      });
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLogoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setSettingsMsg(null);
    const allowedTypes = [
      "image/png",
      "image/svg+xml",
      "image/webp",
      "image/jpeg",
    ];
    if (!allowedTypes.includes(file.type)) {
      setSettingsMsg({
        type: "error",
        text: "Please upload a PNG, SVG, WebP, or JPG logo file.",
      });
      return;
    }

    if (file.size > 819_200) {
      setSettingsMsg({
        type: "error",
        text: "Logo file must be 800 KB or smaller.",
      });
      return;
    }

    if (file.type === "image/svg+xml") {
      const rawSvg = await file.text();
      const sanitized = rawSvg
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
        .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
        .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/javascript:/gi, "");
      const bytes = new TextEncoder().encode(sanitized);
      let binary = "";
      for (const b of bytes) binary += String.fromCharCode(b);
      setLogoUrl(`data:image/svg+xml;base64,${btoa(binary)}`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth !== img.naturalHeight) {
          setSettingsMsg({
            type: "error",
            text: `Logo must be a square (1:1) image. Uploaded image is ${img.naturalWidth}×${img.naturalHeight} px.`,
          });
          return;
        }
        if (img.naturalWidth > 1024) {
          setSettingsMsg({
            type: "error",
            text: `Logo dimensions (${img.naturalWidth}×${img.naturalHeight} px) exceed the 1024×1024 px limit.`,
          });
          return;
        }
        setLogoUrl(result);
      };
      img.onerror = () => {
        setSettingsMsg({
          type: "error",
          text: "Could not read image dimensions. Try another PNG or SVG file.",
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  }

  return (
    <div
      style={
        {
          "--restaurant-accent": accentColor,
          "--accent-primary": accentColor,
        } as React.CSSProperties
      }
    >
      <main className="mx-auto max-w-3xl space-y-6 px-6 py-8 pb-24 md:pb-10 md:pl-28">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#1C211E]">
            Restaurant Settings
          </h2>
          <p className="text-xs text-[#5F665E]">
            Configure your restaurant brand, logo, accent color, guest Wi-Fi,
            Google Review link, and VAT %
          </p>
        </div>

        <BlurFade>
          <section className="surface-card rounded-2xl p-6">
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {settingsMsg && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    settingsMsg.type === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {settingsMsg.text}
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#1C211E]">
                  Restaurant Code (Staff Login &amp; QR URL)
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={48}
                  value={restaurantCode}
                  onChange={(e) =>
                    setRestaurantCode(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, "-")
                        .replace(/-+/g, "-"),
                    )
                  }
                  placeholder="spice-garden"
                  className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#2F5D46]"
                />
                <p className="mt-1 text-[11px] text-amber-700">
                  Used on /staff-login and /m/{restaurantCode || "code"}/... —
                  reprint table QR cards if changed.
                </p>
              </label>

              <div>
                <span className="mb-2 block text-xs font-semibold text-[#1C211E]">
                  Restaurant Logo (Header Brand)
                </span>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E1DED4] bg-[#F6F5F1] p-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E1DED4] bg-[#FBFAF7] shadow-2xs"
                    style={!logoUrl ? { backgroundColor: accentColor } : undefined}
                  >
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={`${restaurant.name} logo preview`}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImagePlus className="h-5 w-5 text-white/90" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-3 py-1.5 text-xs font-medium text-[#1C211E] shadow-2xs transition hover:border-[#2F5D46]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        {logoUrl ? "Change Logo" : "Upload Logo"}
                        <input
                          type="file"
                          accept="image/png,image/svg+xml,image/webp,image/jpeg"
                          onChange={(e) => void handleLogoFileChange(e)}
                          className="sr-only"
                        />
                      </label>
                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => setLogoUrl("")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#5F665E]">
                      Square (1:1) · PNG, SVG, WebP or JPG · Max 800 KB (shown in
                      top headers)
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-[#1C211E]">
                  Brand Accent Color (Applied Across All Restaurant Views)
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {PRESET_ACCENT_COLORS.map((swatch) => {
                    const selected =
                      accentColor.toUpperCase() === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={swatch.label}
                        onClick={() => setAccentColor(swatch.hex)}
                        style={{ backgroundColor: swatch.hex }}
                        className={`h-8 w-8 cursor-pointer rounded-full transition ${
                          selected
                            ? "ring-2 ring-[#1C211E] ring-offset-2"
                            : "border border-[#E1DED4] hover:scale-105"
                        }`}
                      />
                    );
                  })}
                  <input
                    type="color"
                    aria-label="Custom accent color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-8 w-8 cursor-pointer rounded-full border border-[#E1DED4] bg-[#FBFAF7] p-0.5"
                  />
                  <span className="ml-1 font-mono text-xs text-[#5F665E]">
                    {accentColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[#1C211E]">
                    Guest Wi-Fi SSID
                  </span>
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="SpiceGarden_Guest_5G"
                    className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#2F5D46]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[#1C211E]">
                    Guest Wi-Fi Password
                  </span>
                  <div className="relative">
                    <input
                      type={showWifiPassword ? "text" : "password"}
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="Enter guest Wi-Fi password"
                      className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] py-2.5 pl-3.5 pr-10 font-mono text-sm outline-none focus:border-[#2F5D46]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWifiPassword((prev) => !prev)}
                      aria-label={
                        showWifiPassword
                          ? "Hide Wi-Fi password"
                          : "Show Wi-Fi password"
                      }
                      className="absolute right-3 top-2.5 cursor-pointer text-[#5F665E] hover:text-[#1C211E]"
                    >
                      {showWifiPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-semibold text-[#1C211E]">
                    Google Maps Review URL
                  </span>
                  <input
                    type="url"
                    value={googleReviewUrl}
                    onChange={(e) => setGoogleReviewUrl(e.target.value)}
                    placeholder="https://g.page/r/..."
                    className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#2F5D46]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[#1C211E]">
                    VAT %
                  </span>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={vatPercent}
                      onChange={(e) => setVatPercent(e.target.value)}
                      className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] py-2.5 pl-3.5 pr-10 text-sm tabular-nums outline-none focus:border-[#2F5D46]"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-2.5 text-xs font-semibold text-[#5F665E]">
                      %
                    </span>
                  </div>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="btn-tactile-primary inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {savingSettings ? (
                  <ButtonSpinner />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingSettings ? "Saving..." : "Save Restaurant Settings"}
              </button>
            </form>
          </section>
        </BlurFade>
      </main>
    </div>
  );
}
