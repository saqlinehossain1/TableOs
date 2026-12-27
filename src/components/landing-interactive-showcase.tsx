"use client";

import {
  BarChart3,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Crown,
  Gamepad2,
  Lock,
  Receipt,
  Smartphone,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import { useState } from "react";
import { MagicCard, NumberTicker } from "@/components/ui/magic-ui";

type PreviewRole = "guest" | "waiter" | "kds" | "sales";

const ROLE_TABS: {
  id: PreviewRole;
  label: string;
  icon: typeof Smartphone;
}[] = [
  { id: "guest", label: "Guest Hub", icon: Smartphone },
  { id: "waiter", label: "Waiter", icon: BellRing },
  { id: "kds", label: "Dark KDS", icon: ChefHat },
  { id: "sales", label: "Z-Report", icon: BarChart3 },
];

export function HeroInteractivePreview() {
  const [role, setRole] = useState<PreviewRole>("guest");

  return (
    <div className="rounded-3xl border border-[#E1DED4] bg-[#EDEBE4]/80 p-4 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] sm:p-6">
      {/* Interactive Role Preview Switcher */}
      <div
        role="tablist"
        aria-label="TableOS platform live preview"
        className="mb-4 grid grid-cols-4 gap-1.5 rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] p-1.5 shadow-2xs"
      >
        {ROLE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = role === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRole(tab.id)}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition duration-200 ${
                active
                  ? "bg-[#2F5D46] text-[#F6F5F1] shadow-xs"
                  : "text-[#5F665E] hover:bg-[#EDEBE4]/60 hover:text-[#1C211E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Preview Canvas */}
      {role === "guest" && (
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-12">
          <div className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:col-span-7">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="font-display text-sm font-semibold text-zinc-900">
                  Spice Garden Dhaka
                </p>
                <p className="text-[11px] text-zinc-500">6-Section Table Hub</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium tracking-[0.03em] text-amber-800">
                <Crown className="h-3 w-3" />
                VIP-1
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 flex items-center justify-between rounded-xl border border-orange-200 bg-gradient-to-r from-[#FFF7ED] to-white p-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EA580C] text-white">
                    <UtensilsCrossed className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-zinc-900">
                      Menu &amp; Order
                    </p>
                    <p className="text-[10px] text-zinc-500">42 dishes live</p>
                  </div>
                </div>
                <span className="rounded-lg bg-zinc-900 px-2 py-1 text-[10px] font-bold text-white">
                  Open
                </span>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-2.5">
                <div className="flex items-center justify-between">
                  <Wifi className="h-3.5 w-3.5 text-zinc-400" />
                  <Lock className="h-3 w-3 text-amber-500" />
                </div>
                <p className="mt-1.5 text-[11px] font-bold text-zinc-800">
                  Guest Wi-Fi
                </p>
                <p className="text-[9px] text-zinc-500">Unlocks on confirm</p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
                <div className="flex items-center justify-between">
                  <Receipt className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="text-[11px] font-semibold tabular-nums text-emerald-700">
                    ৳1,250
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-semibold text-zinc-800">
                  Split Bill
                </p>
                <p className="text-[10px] text-emerald-700">Equal / By Item</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:col-span-5">
            <div className="surface-card animate-float-slow flex items-center justify-between gap-2 rounded-2xl p-3.5">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900">
                    Split 3 Friends
                  </p>
                  <p className="text-[11px] font-semibold tabular-nums text-[#C2410C]">
                    ৳417 / friend
                  </p>
                </div>
              </div>
              <Users className="h-4 w-4 text-[#C2410C]" />
            </div>

            <div className="surface-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-900">
                  Unlocked Lounge
                </span>
                <Gamepad2 className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Tic-Tac-Toe &amp; 10s Tap Rush while food cooks.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5">
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium tracking-[0.03em] text-emerald-700">
                  EN / বাংলা
                </span>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium tracking-[0.03em] text-amber-800">
                  Write-Only Review
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {role === "waiter" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-zinc-900">
              Waiter Portal · Live Floor
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live 5s
            </span>
          </div>

          <div className="surface-card flex items-center justify-between rounded-2xl border-rose-200 bg-rose-50/60 p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-rose-600 shadow-2xs">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-900">
                  Table 4 · Water / Tissue
                </p>
                <p className="text-[11px] tabular-nums text-zinc-500">
                  12s ago · Live Alert
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-medium text-white shadow-2xs">
              Resolve
            </span>
          </div>

          <div className="surface-card rounded-2xl border-amber-200/90 bg-[#FAF8F5] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-white">
                  VIP-1
                </span>
                <span className="text-xs font-semibold tabular-nums text-zinc-900">
                  Order #104 Pending
                </span>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#C2410C]">
                ৳1,250
              </span>
            </div>
            <p className="mt-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700">
              2× Old Dhaka Mutton Kacchi, 1× Mint Borhani
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-2.5">
              <div className="flex items-center gap-1">
                <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600">
                  10m
                </span>
                <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                  15m
                </span>
                <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600">
                  20m
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#EA580C] px-3 py-1.5 text-[11px] font-medium text-white shadow-2xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm &amp; Send (15m)
              </span>
            </div>
          </div>
        </div>
      )}

      {role === "kds" && (
        <div className="rounded-2xl border border-slate-800 bg-[#09090B] p-4 text-slate-100 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <ChefHat className="h-4 w-4 text-orange-400" />
              Kitchen Display (KDS)
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Live 4s
              </span>
              <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                86 Stock Out
              </span>
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-500/50 bg-slate-900/95 p-3 shadow-[0_0_20px_-10px_rgba(245,158,11,0.35)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tabular-nums text-white">
                  #104 ·{" "}
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                    VIP-1
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium tabular-nums text-amber-300">
                  <Clock className="h-3 w-3" />
                  11m
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-white">
                2× Mutton Kacchi (Full)
              </p>
              <p className="mt-0.5 text-[11px] text-amber-300">
                Note: Less spicy
              </p>
              <div className="mt-3 rounded-lg bg-[#EA580C] py-1.5 text-center text-[11px] font-medium text-white">
                Start Cooking
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/45 bg-slate-900/95 p-3 shadow-[0_0_20px_-10px_rgba(16,185,129,0.35)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tabular-nums text-emerald-300">
                  #103 · Table 2
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  READY
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-slate-200">
                1× Butter Chicken Masala
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                2× Garlic Butter Naan
              </p>
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-1.5 text-center text-[11px] font-medium text-emerald-300">
                Waiting for Waiter Pickup
              </div>
            </div>
          </div>
        </div>
      )}

      {role === "sales" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="surface-card rounded-2xl p-3.5">
              <p className="text-[11px] font-medium text-zinc-500">
                Paid Net Sales (Today)
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-zinc-900">
                ৳48,650
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                Paid bills only
              </p>
            </div>
            <div className="surface-card rounded-2xl p-3.5">
              <p className="text-[11px] font-medium text-zinc-500">
                80mm Z-Report Mix
              </p>
              <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-zinc-100">
                <div className="w-[30%] bg-emerald-500" />
                <div className="w-[38%] bg-indigo-500" />
                <div className="w-[32%] bg-[#EA580C]" />
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-600">
                Cash · POS Card · bKash
              </p>
            </div>
          </div>

          <div className="surface-card flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
              <Sparkles className="h-3.5 w-3.5 text-[#C2410C]" />
              Filterable by Day · Month · All Time
            </span>
            <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white">
              ⌘P Print
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function LandingMetricsRow() {
  return (
    <section
      aria-label="Key TableOS metrics"
      className="mx-auto max-w-7xl px-6 pb-8 pt-2"
    >
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <MagicCard className="rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-5">
          <p className="text-xs font-medium text-[#5F665E]">
            Guest Modules in QR Hub
          </p>
          <p className="font-display mt-1.5 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#1C211E]">
            <NumberTicker value={6} />
          </p>
          <p className="mt-1 text-xs font-normal leading-relaxed text-[#5F665E]">
            Menu, Waiter, Wi-Fi, Games, Split, Review
          </p>
        </MagicCard>

        <MagicCard className="rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-5">
          <p className="text-xs font-medium text-[#5F665E]">
            Waiter Verification Gate
          </p>
          <p className="font-display mt-1.5 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#2F5D46]">
            <NumberTicker value={100} suffix="%" />
          </p>
          <p className="mt-1 text-xs font-normal leading-relaxed text-[#5F665E]">
            Zero fake kitchen tickets
          </p>
        </MagicCard>

        <MagicCard className="rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-5">
          <p className="text-xs font-medium text-[#5F665E]">
            Staff PIN Login Time
          </p>
          <p className="font-display mt-1.5 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#2F5D46]">
            <NumberTicker value={4} suffix=" Digits" />
          </p>
          <p className="mt-1 text-xs font-normal leading-relaxed text-[#5F665E]">
            Shared-tablet ready shift access
          </p>
        </MagicCard>

        <MagicCard className="rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-5">
          <p className="text-xs font-medium text-[#5F665E]">
            Guest App Download Required
          </p>
          <p className="font-display mt-1.5 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#1C211E]">
            <NumberTicker value={0} prefix="৳" />
          </p>
          <p className="mt-1 text-xs font-normal leading-relaxed text-[#5F665E]">
            Instant EN / বাংলা mobile browser UI
          </p>
        </MagicCard>
      </div>
    </section>
  );
}
