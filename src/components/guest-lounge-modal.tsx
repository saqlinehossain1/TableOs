"use client";

import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Gamepad2,
  Lock,
  Wifi,
} from "lucide-react";
import { useState } from "react";
import { GuestMiniGames } from "@/components/guest-mini-games";
import type { GuestWifiPayload } from "@/lib/guest-experience";

export function GuestWifiPanel({
  lang,
  wifi,
}: {
  lang: "en" | "bn";
  wifi: GuestWifiPayload;
}) {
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
    <div className="surface-card rounded-3xl p-5">
      <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
        <Wifi className="h-5 w-5 text-emerald-600" />
        <h2 className="font-display text-base font-extrabold text-zinc-900">
          {lang === "bn" ? "গেস্ট ওয়াই-ফাই অ্যাক্সেস" : "Guest Wi-Fi Access"}
        </h2>
      </div>

      <div className="mt-4 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4">
        {wifi.unlocked ? (
          wifi.configured ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Wifi className="h-3 w-3" />
                  {lang === "bn" ? "আনলকড" : "Wi-Fi Unlocked"}
                </span>
                {wifi.ssid && (
                  <span className="font-mono text-xs font-bold text-zinc-800">
                    {wifi.ssid}
                  </span>
                )}
              </div>

              {wifi.password ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5">
                  <span className="font-mono text-sm font-bold text-zinc-900">
                    {showPassword
                      ? wifi.password
                      : "•".repeat(Math.min(12, wifi.password.length))}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="rounded-lg bg-zinc-100 p-1.5 text-zinc-600 hover:bg-zinc-200"
                      aria-label="Toggle password"
                    >
                      {showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPassword}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copied
                        ? lang === "bn"
                          ? "কপি হয়েছে"
                          : "Copied"
                        : lang === "bn"
                          ? "কপি"
                          : "Copy"}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-600">
                  {lang === "bn"
                    ? "এই রেস্টুরেন্টে ওয়াই-ফাই পাসওয়ার্ড নেই (ওপেন নেটওয়ার্ক)।"
                    : "Open network — no password required."}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              {lang === "bn"
                ? "রেস্টুরেন্ট এখনো গেস্ট ওয়াই-ফাই সেট করেনি।"
                : "Guest Wi-Fi credentials have not been added by the restaurant yet."}
            </p>
          )
        ) : (
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-900">
                {lang === "bn"
                  ? "অর্ডার কনফার্ম হলেই ওয়াই-ফাই আনলক হবে"
                  : "Wi-Fi unlocks after waiter verification"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                {lang === "bn"
                  ? "নিরাপত্তার জন্য ওয়েটার আপনার প্রথম অর্ডার কনফার্ম করা মাত্রই এখানে ওয়াই-ফাই পাসওয়ার্ড আনলক হয়ে যাবে।"
                  : "To prevent remote misuse, guest Wi-Fi password unlocks automatically once your waiter confirms your first order."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function GuestGamesPanel({
  lang,
  unlocked,
}: {
  lang: "en" | "bn";
  unlocked: boolean;
}) {
  return (
    <div className="surface-card rounded-3xl p-5">
      <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
        <Gamepad2 className="h-5 w-5 text-[#C2410C]" />
        <h2 className="font-display text-base font-extrabold text-zinc-900">
          {lang === "bn" ? "টেবিল মিনি-গেমস" : "Table Mini-Games"}
        </h2>
      </div>

      <div className="mt-4">
        {unlocked ? (
          <GuestMiniGames lang={lang} />
        ) : (
          <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/50 px-4 py-8 text-center">
            <Lock className="mx-auto h-7 w-7 text-amber-600" />
            <p className="mt-2 text-xs font-bold text-zinc-900">
              {lang === "bn"
                ? "অর্ডার কনফার্ম হওয়ার পর গেম আনলক হবে"
                : "Locked until order confirmation"}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {lang === "bn"
                ? "অর্ডার কনফার্ম হলে Tic-Tac-Toe এবং 10s Tap Rush আনলক হবে।"
                : "Place an order and get waiter verification to unlock Tic-Tac-Toe & 10s Tap Rush while waiting."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
