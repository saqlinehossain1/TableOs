"use client";

import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import type { GuestLang } from "@/lib/guest-copy";
import type { GuestWifiPayload } from "@/lib/guest-experience";

const COPY = {
  en: {
    wifi: "Guest Wi-Fi",
    wifiLocked: "The password shows here once a waiter confirms your first order.",
    wifiNone: "This restaurant has not added guest Wi-Fi.",
    network: "Network",
    password: "Password",
    open: "No password needed.",
    show: "Show the password",
    hide: "Hide the password",
    copy: "Copy",
    copied: "Copied",
  },
  bn: {
    wifi: "গেস্ট ওয়াই-ফাই",
    wifiLocked: "ওয়েটার প্রথম অর্ডার নিশ্চিত করলে পাসওয়ার্ড এখানে দেখা যাবে।",
    wifiNone: "এই রেস্টুরেন্টে গেস্ট ওয়াই-ফাই নেই।",
    network: "নেটওয়ার্ক",
    password: "পাসওয়ার্ড",
    open: "পাসওয়ার্ড লাগবে না।",
    show: "পাসওয়ার্ড দেখুন",
    hide: "পাসওয়ার্ড লুকান",
    copy: "কপি",
    copied: "কপি হয়েছে",
  },
};

export function GuestWifiPanel({
  lang,
  wifi,
}: {
  lang: GuestLang;
  wifi: GuestWifiPayload;
}) {
  const t = COPY[lang];
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopyPassword() {
    if (!wifi.password) return;
    try {
      await navigator.clipboard.writeText(wifi.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowPassword(true);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t.wifi}</h2>
      {!wifi.configured ? (
        <p className="text-(--text-muted)">{t.wifiNone}</p>
      ) : !wifi.unlocked ? (
        <p className="text-(--text-muted)">{t.wifiLocked}</p>
      ) : (
        <>
          <dl className="space-y-1">
            {wifi.ssid && (
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt className="text-(--text-muted)">{t.network}</dt>
                <dd className="min-w-0 font-semibold">{wifi.ssid}</dd>
              </div>
            )}
            {wifi.password && (
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt className="text-(--text-muted)">{t.password}</dt>
                <dd className="min-w-0 font-semibold">
                  {showPassword ? wifi.password : "••••••••"}
                </dd>
              </div>
            )}
          </dl>
          {wifi.password ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCopyPassword}
                className="ui-button flex-1"
              >
                {copied ? (
                  <Check aria-hidden className="h-5 w-5" />
                ) : (
                  <Copy aria-hidden className="h-5 w-5" />
                )}
                <span aria-live="polite">{copied ? t.copied : t.copy}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? t.hide : t.show}
                className="ui-button w-14 px-0!"
              >
                {showPassword ? (
                  <EyeOff aria-hidden className="h-5 w-5" />
                ) : (
                  <Eye aria-hidden className="h-5 w-5" />
                )}
              </button>
            </div>
          ) : (
            <p>{t.open}</p>
          )}
        </>
      )}
    </section>
  );
}
