import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  KeyRound,
  Map as MapIcon,
  Minus,
  Monitor,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  HeroInteractivePreview,
  LandingMetricsRow,
} from "@/components/landing-interactive-showcase";
import {
  BlurFade,
  HospitalityIconCloud,
  MarqueeStrip,
} from "@/components/motion-primitives";
import {
  BorderBeamCard,
  MagicCard,
  ShimmerLink,
  TypingAnimation,
} from "@/components/ui/magic-ui";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MARQUEE_ITEMS = [
  { label: "6-Section Guest Table Hub", tag: "Zero App Install" },
  { label: "Waiter Table Verification", tag: "Anti-Prank" },
  { label: "Equal & By-Item Split Bill", tag: "Cash · Card · bKash" },
  { label: "2D Drag & Drop Floor Map", tag: "VIP & Reserved" },
  { label: "4-Digit Staff PIN Pad", tag: "Shift Ready" },
  { label: "Dark-Mode Kitchen Display", tag: "Live 4s KDS" },
  { label: "Paid-Only Sales Z-Report", tag: "80mm Print" },
  { label: "Bilingual Interface", tag: "EN / বাংলা" },
];

const COMPARISON_ROWS = [
  {
    feature: "Zero-app QR table hub (Menu, Wi-Fi, Games, Split Bill)",
    paper: false,
    legacy: "Partial",
    tableos: true,
  },
  {
    feature: "Waiter verification gate before hitting kitchen",
    paper: false,
    legacy: false,
    tableos: true,
  },
  {
    feature: "Interactive 2D drag & drop floor map with VIP/Reserved",
    paper: false,
    legacy: "Add-on",
    tableos: true,
  },
  {
    feature: "Equal & by-item Split Bill with MFS / Cash tracking",
    paper: false,
    legacy: false,
    tableos: true,
  },
  {
    feature: "Dark-mode KDS + One-Tap 86 Out-of-Stock sync",
    paper: false,
    legacy: "Hardware $$$",
    tableos: true,
  },
  {
    feature: "Paid-only revenue Z-Report (Day / Month / All Time)",
    paper: false,
    legacy: "Paid Add-on",
    tableos: true,
  },
];

const PRICING_TIERS = [
  {
    name: "Trial",
    price: "৳0",
    cadence: "14-day full access",
    desc: "Launch in minutes and test the complete QR-to-kitchen dining flow on your real floor.",
    tables: "Up to 10 tables",
    featured: false,
    cta: "Start Free Trial",
    features: [
      "6-Section Guest QR Hub (EN / বাংলা)",
      "Waiter Portal & Dark-Mode KDS",
      "2D Floor Planner & Printable QR PNGs",
      "Equal & By-Item Bill Splitter",
    ],
  },
  {
    name: "Pro",
    price: "৳3,500",
    cadence: "/ month",
    desc: "Built for busy multi-zone dining rooms, VIP lounges, and high-volume kitchen lines.",
    tables: "Up to 50+ tables",
    featured: true,
    cta: "Get Pro Plan",
    features: [
      "Everything in Basic + Priority Onboarding",
      "Paid-Only Sales & 80mm Z-Report Ledger",
      "One-Tap 86 Kitchen Stock Sync",
      "Unlimited Waiter, Chef & Manager PINs",
      "Private Guest Feedback & Google Review Link",
    ],
  },
  {
    name: "Basic",
    price: "৳1,500",
    cadence: "/ month",
    desc: "Ideal for cozy cafes and single-floor bistros wanting fast table turnover.",
    tables: "Up to 25 tables",
    featured: false,
    cta: "Choose Basic",
    features: [
      "Full Digital Menu with Variants & Allergens",
      "4-Digit Staff PIN Portal & Alerts",
      "Post-Confirm Wi-Fi Unlock & Mini-Games",
      "Daily & Monthly Paid Revenue Summary",
    ],
  },
];

export default async function HomePage() {
  let dashboardHref: string | null = null;
  try {
    const session = await getVerifiedSession();
    if (session) {
      dashboardHref = resolveRedirectPath(session);
    }
  } catch {
    // Database may not be configured yet during initial preview.
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-zinc-900">
      {/* 1. Sticky Frosted Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#FAF8F5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5">
          <Link
            href="/"
            className="flex cursor-pointer items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
          >
            <div className="btn-tactile-primary flex h-9 w-9 items-center justify-center rounded-xl">
              <QrCode className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-normal tracking-[-0.015em] text-zinc-900">
              TableOS
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 md:flex"
          >
            <a
              href="#bento-features"
              className="text-sm font-medium text-zinc-600 transition duration-150 hover:text-zinc-900"
            >
              Platform
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-zinc-600 transition duration-150 hover:text-zinc-900"
            >
              Workflow
            </a>
            <a
              href="#compare"
              className="text-sm font-medium text-zinc-600 transition duration-150 hover:text-zinc-900"
            >
              Compare
            </a>
            <a
              href="#pricing"
              className="text-sm font-medium text-zinc-600 transition duration-150 hover:text-zinc-900"
            >
              Pricing
            </a>
            <Link
              href="/staff-login"
              className="text-sm font-medium text-zinc-600 transition duration-150 hover:text-zinc-900"
            >
              Staff PIN
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="btn-tactile-dark inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden cursor-pointer rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-200/60 hover:text-zinc-900 sm:inline-flex"
                >
                  Sign in
                </Link>
                <ShimmerLink
                  href="/register"
                  className="rounded-xl px-4 py-2.5 text-sm font-medium"
                >
                  Register Restaurant
                </ShimmerLink>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Split Hero Section */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto max-w-7xl px-6 pb-10 pt-10 lg:pt-14">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column */}
              <BlurFade className="flex flex-col items-start gap-5 lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-orange-200/90 bg-[#FFF7ED] px-3.5 py-1.5 text-xs font-medium text-[#C2410C] shadow-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hospitality Operating System · Steps 1–6 Live
                </span>

                <h1 className="font-display min-h-[2.15em] text-5xl font-normal tracking-[-0.02em] leading-[1.06] text-zinc-900 sm:text-6xl lg:text-[4.15rem] lg:leading-[1.05]">
                  <TypingAnimation
                    prefixText="Every table connected. "
                    highlightText="Zero app downloads."
                    durationMs={34}
                    highlightClassName="bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-amber-600 bg-clip-text text-transparent"
                  />
                </h1>

                <p className="max-w-[52ch] text-base font-normal leading-[1.65] text-zinc-600">
                  Guests scan their table QR to open a smart 6-section dining
                  hub—browse dishes, call a waiter, unlock Wi-Fi &amp; table
                  games after confirmation, and split bills fairly with friends.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <ShimmerLink
                    href="/register"
                    className="rounded-xl px-6 py-3.5 text-sm font-semibold"
                  >
                    Start Free Trial
                    <ArrowRight className="h-4 w-4" />
                  </ShimmerLink>
                  <Link
                    href="/staff-login"
                    className="btn-tactile-outline inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-medium text-zinc-900"
                  >
                    <KeyRound className="h-4 w-4 text-[#C2410C]" />
                    Staff / Kitchen PIN Login
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-zinc-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Anti-prank waiter gate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Split Bill (Equal &amp; By Item)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Paid-only 80mm Z-Report
                  </span>
                </div>
              </BlurFade>

              {/* Right Column: Interactive Role Switcher Showcase */}
              <BlurFade delayMs={120} className="lg:col-span-6">
                <BorderBeamCard>
                  <HeroInteractivePreview />
                </BorderBeamCard>
              </BlurFade>
            </div>
          </div>
        </section>

        {/* Animated KPI Counters */}
        <LandingMetricsRow />

        {/* Infinite Marquee Strip */}
        <section
          aria-label="Platform capabilities ticker"
          className="border-y border-zinc-200/80 bg-white/80 py-3"
        >
          <div className="mx-auto max-w-7xl px-6">
            <MarqueeStrip items={MARQUEE_ITEMS} />
          </div>
        </section>

        {/* 3. Bento Grid Platform Showcase */}
        <section id="bento-features" className="mx-auto max-w-7xl px-6 py-16">
          <BlurFade>
            <div className="max-w-[54ch]">
              <span className="text-xs font-medium text-[#C2410C]">
                Platform Architecture
              </span>
              <h2 className="font-display mt-1.5 text-3xl font-normal tracking-[-0.02em] text-zinc-900 sm:text-[2.5rem] sm:leading-[1.12]">
                Built for every table, shift, and kitchen line.
              </h2>
              <p className="mt-2.5 text-sm font-normal leading-[1.65] text-zinc-600">
                Six role-isolated workspaces synchronized around a single source
                of truth—from guest QR tables to executive Z-Reports.
              </p>
            </div>
          </BlurFade>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Bento 1: Interactive 2D Floor Map */}
            <BlurFade delayMs={40} className="lg:col-span-7">
              <MagicCard className="flex h-full flex-col justify-between rounded-3xl p-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    <MapIcon className="h-3.5 w-3.5" />
                    Interactive 2D Floor Planner
                  </div>
                  <h3 className="mt-3 text-lg font-semibold tracking-[-0.015em] text-zinc-900">
                    Drag tables, mark VIP &amp; Reserved, rotate QR tokens
                  </h3>
                  <p className="mt-1 text-sm font-normal leading-relaxed text-zinc-600">
                    Design your actual floor layout top-down. Tap any table to
                    rename, download printable QR PNGs, or monitor live bills.
                  </p>
                </div>

                <div
                  className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4"
                  style={{
                    backgroundImage:
                      "radial-gradient(#d4d4d8 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }}
                >
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 shadow-xs">
                    <Crown className="h-4 w-4 text-amber-700" />
                    <span className="mt-1 text-xs font-semibold text-amber-950">
                      VIP-1
                    </span>
                    <span className="text-[11px] text-amber-800">8 seats</span>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-full border-2 border-zinc-300 bg-white p-3 shadow-xs">
                    <span className="text-xs font-semibold text-zinc-900">
                      Table 1
                    </span>
                    <span className="text-[11px] text-zinc-500">2 seats</span>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-indigo-400 bg-indigo-50 p-3 shadow-xs">
                    <span className="text-xs font-semibold text-indigo-950">
                      Table 4
                    </span>
                    <span className="mt-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white">
                      Reserved
                    </span>
                  </div>
                </div>
              </MagicCard>
            </BlurFade>

            {/* Bento 2: Split Bill & Dependency-Locked Guest Hub */}
            <BlurFade delayMs={90} className="lg:col-span-5">
              <MagicCard className="flex h-full flex-col justify-between rounded-3xl p-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                    <Users className="h-3.5 w-3.5" />
                    Group Dining · Split Bill
                  </div>
                  <h3 className="mt-3 text-lg font-semibold tracking-[-0.015em] text-zinc-900">
                    Split equally or item-by-item with friends
                  </h3>
                  <p className="mt-1 text-sm font-normal leading-relaxed text-zinc-600">
                    Every diner pays their exact share via Cash, POS Card, or
                    bKash/Nagad TxnID while Wi-Fi &amp; reviews stay dependency-gated.
                  </p>
                </div>

                <div className="mt-5 space-y-2.5 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4">
                  <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 shadow-2xs">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800">
                      <Receipt className="h-4 w-4 text-[#C2410C]" />
                      ৳1,250 ÷ 3 Friends
                    </span>
                    <span className="rounded-lg bg-[#FFF7ED] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#C2410C]">
                      ৳417 ea
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-emerald-900">
                      Waiter confirmed → Wi-Fi &amp; Games unlocked
                    </span>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  </div>
                </div>
              </MagicCard>
            </BlurFade>

            {/* Bento 3: Connected Icon Cloud */}
            <BlurFade delayMs={130} className="lg:col-span-5">
              <MagicCard className="flex h-full flex-col justify-between rounded-3xl p-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-medium text-[#C2410C]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Connected Ecosystem
                  </div>
                  <h3 className="mt-3 text-lg font-semibold tracking-[-0.015em] text-zinc-900">
                    Every practical hospitality touchpoint built in
                  </h3>
                </div>
                <div className="mt-4 rounded-2xl border border-zinc-200/80 bg-[#FAF8F5] p-3">
                  <HospitalityIconCloud />
                </div>
              </MagicCard>
            </BlurFade>

            {/* Bento 4: Dark-Mode Kitchen Display */}
            <BlurFade delayMs={170} className="lg:col-span-7">
              <div className="surface-card-hover flex h-full flex-col justify-between rounded-3xl border border-slate-800 bg-[#09090B] p-6 text-white shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-orange-400">
                        <Monitor className="h-3.5 w-3.5" />
                        Dark-Mode Kitchen Display (KDS)
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        Live 4s
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold tracking-[-0.015em] text-white">
                      High-contrast line tickets + One-Tap 86 Stock Sync
                    </h3>
                    <p className="mt-1 text-sm font-normal leading-relaxed text-slate-400">
                      Confirmed orders arrive grouped by table with live wait
                      timers and instant Out-of-Stock sync back to guest QR menus.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-amber-500/50 bg-slate-900/95 p-4 shadow-[0_0_24px_-12px_rgba(245,158,11,0.35)]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tabular-nums text-orange-400">
                        #104 · VIP-1
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium tabular-nums text-amber-300">
                        <Clock className="h-3 w-3" />
                        12m
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-200">
                      2× Mutton Kacchi · 1× Mint Borhani
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/45 bg-slate-900/95 p-4 shadow-[0_0_24px_-12px_rgba(16,185,129,0.35)]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tabular-nums text-emerald-400">
                        #103 · Table 2
                      </span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Ready to Serve
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">
                      1× Butter Chicken · 2× Garlic Naan
                    </p>
                  </div>
                </div>
              </div>
            </BlurFade>
          </div>
        </section>

        {/* 4. 3-Step Workflow Strip */}
        <section
          id="how-it-works"
          className="border-y border-zinc-200/80 bg-white/75 py-16"
        >
          <div className="mx-auto max-w-7xl px-6">
            <BlurFade>
              <div className="max-w-[54ch]">
                <span className="text-xs font-medium text-[#C2410C]">
                  Dining-to-Kitchen Flow
                </span>
                <h2 className="font-display mt-1.5 text-3xl font-normal tracking-[-0.02em] text-zinc-900 sm:text-[2.5rem] sm:leading-[1.12]">
                  How TableOS Keeps Service Fast &amp; Safe
                </h2>
                <p className="mt-2 text-sm font-normal leading-[1.65] text-zinc-600">
                  Floor staff stay in full command while guests get effortless
                  bilingual ordering, lounge games, and split checkout.
                </p>
              </div>
            </BlurFade>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              <BlurFade delayMs={40}>
                <MagicCard className="flex h-full flex-col gap-3 rounded-2xl bg-[#FAF8F5] p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold tracking-[-0.012em] text-zinc-900">
                    1. Scan QR &amp; Explore Hub
                  </h3>
                  <p className="text-sm font-normal leading-relaxed text-zinc-600">
                    Guests land on a clean 6-section Table Hub—Menu, Call Waiter,
                    and dependency-gated Wi-Fi, Games, Split Bill &amp; Reviews.
                  </p>
                </MagicCard>
              </BlurFade>

              <BlurFade delayMs={100}>
                <MagicCard className="flex h-full flex-col gap-3 rounded-2xl bg-[#FAF8F5] p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <BadgeCheck className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold tracking-[-0.012em] text-zinc-900">
                    2. Waiter Verifies &amp; Kitchen Fires
                  </h3>
                  <p className="text-sm font-normal leading-relaxed text-zinc-600">
                    Waiters confirm seated tables with estimated prep times,
                    sending clean tickets to the Dark KDS and unlocking Wi-Fi.
                  </p>
                </MagicCard>
              </BlurFade>

              <BlurFade delayMs={160}>
                <MagicCard className="flex h-full flex-col gap-3 rounded-2xl bg-[#FAF8F5] p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold tracking-[-0.012em] text-zinc-900">
                    3. Split Bill &amp; Settle Z-Report
                  </h3>
                  <p className="text-sm font-normal leading-relaxed text-zinc-600">
                    Friends split bills equally or by item. Only staff-settled
                    PAID bills feed your Day / Month / All-Time 80mm Z-Report.
                  </p>
                </MagicCard>
              </BlurFade>
            </div>
          </div>
        </section>

        {/* 5. Comparison Table (ui-ux-pro-max Recommended Pattern) */}
        <section id="compare" className="mx-auto max-w-7xl px-6 py-16">
          <BlurFade>
            <div className="mx-auto max-w-[54ch] text-center">
              <span className="text-xs font-medium text-[#C2410C]">
                Why Switch
              </span>
              <h2 className="font-display mt-1.5 text-3xl font-normal tracking-[-0.02em] text-zinc-900 sm:text-[2.5rem] sm:leading-[1.12]">
                TableOS vs. Static QR Menus &amp; Legacy POS
              </h2>
              <p className="mt-2 text-sm font-normal leading-[1.65] text-zinc-600">
                Designed specifically for modern dining rooms without expensive
                proprietary terminals.
              </p>
            </div>
          </BlurFade>

          <div className="surface-card mt-8 overflow-x-auto rounded-3xl">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-[#FAF8F5]">
                  <th className="px-6 py-4 text-sm font-semibold text-zinc-900">
                    Hospitality Capability
                  </th>
                  <th className="px-5 py-4 text-center text-xs font-medium text-zinc-500">
                    Paper / PDF Menu
                  </th>
                  <th className="px-5 py-4 text-center text-xs font-medium text-zinc-500">
                    Legacy POS
                  </th>
                  <th className="bg-[#FFF7ED] px-6 py-4 text-center font-display text-base font-normal text-[#C2410C]">
                    TableOS SaaS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-6 py-4 font-medium text-zinc-800">
                      {row.feature}
                    </td>
                    <td className="px-5 py-4 text-center text-xs text-zinc-400">
                      <Minus className="mx-auto h-4 w-4 text-zinc-300" />
                    </td>
                    <td className="px-5 py-4 text-center text-xs font-semibold text-zinc-500">
                      {row.legacy === false ? (
                        <Minus className="mx-auto h-4 w-4 text-zinc-300" />
                      ) : (
                        row.legacy
                      )}
                    </td>
                    <td className="bg-[#FFF7ED]/70 px-6 py-4 text-center">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <Check className="h-4 w-4" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Transparent SaaS Pricing Tiers */}
        <section
          id="pricing"
          className="border-t border-zinc-200/80 bg-white/75 py-16"
        >
          <div className="mx-auto max-w-7xl px-6">
            <BlurFade>
              <div className="mx-auto max-w-[54ch] text-center">
                <span className="text-xs font-medium text-[#C2410C]">
                  Simple Restaurant Plans
                </span>
                <h2 className="font-display mt-1.5 text-3xl font-normal tracking-[-0.02em] text-zinc-900 sm:text-[2.5rem] sm:leading-[1.12]">
                  Start free on Trial. Scale as tables grow.
                </h2>
                <p className="mt-2 text-sm font-normal leading-[1.65] text-zinc-600">
                  Self-serve restaurant onboarding approved rapidly by the
                  TableOS team—no hardware lock-in.
                </p>
              </div>
            </BlurFade>

            <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => {
                const cardInner = (
                  <div className="flex h-full flex-col justify-between p-6 sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-2xl font-normal text-zinc-900">
                          {tier.name}
                        </h3>
                        {tier.featured ? (
                          <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-medium text-[#C2410C]">
                            Most Popular
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-zinc-600">
                            {tier.tables}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-4xl font-semibold tracking-[-0.025em] tabular-nums text-zinc-900">
                          {tier.price}
                        </span>
                        <span className="text-sm font-normal text-zinc-500">
                          {tier.cadence}
                        </span>
                      </div>

                      {tier.featured && (
                        <p className="mt-1 text-xs font-medium text-[#C2410C]">
                          {tier.tables}
                        </p>
                      )}

                      <p className="mt-3 text-sm font-normal leading-[1.6] text-zinc-600">
                        {tier.desc}
                      </p>

                      <ul className="mt-5 space-y-2.5 border-t border-zinc-100 pt-5 text-[13px] font-normal leading-relaxed text-zinc-700">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7">
                      {tier.featured ? (
                        <ShimmerLink
                          href="/register"
                          className="w-full rounded-xl py-3 text-sm font-semibold"
                        >
                          {tier.cta}
                          <ArrowRight className="h-4 w-4" />
                        </ShimmerLink>
                      ) : (
                        <Link
                          href="/register"
                          className="btn-tactile-outline inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-zinc-900"
                        >
                          {tier.cta}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                );

                if (tier.featured) {
                  return (
                    <BorderBeamCard key={tier.name}>{cardInner}</BorderBeamCard>
                  );
                }
                return (
                  <MagicCard
                    key={tier.name}
                    className="rounded-3xl bg-[#FAF8F5]/60"
                  >
                    {cardInner}
                  </MagicCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Bottom Conversion CTA Banner */}
        <section className="mx-auto max-w-7xl px-6 py-14">
          <div className="relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-10 text-white shadow-2xl sm:px-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#EA580C]/25 blur-3xl"
            />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-[54ch]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-orange-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ready in Under 5 Minutes
                </span>
                <h2 className="font-display mt-3 text-3xl font-normal tracking-[-0.02em] text-white sm:text-4xl">
                  Launch TableOS across your dining floor tonight.
                </h2>
                <p className="mt-2 text-sm font-normal leading-[1.65] text-zinc-300">
                  Sign up your restaurant, upload your menu, print table QR
                  cards, and issue 4-digit PINs to waiters &amp; kitchen staff.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <ShimmerLink
                  href="/register"
                  className="rounded-xl px-6 py-3.5 text-sm font-semibold"
                >
                  Register Your Restaurant
                  <ArrowRight className="h-4 w-4" />
                </ShimmerLink>
                <Link
                  href="/login"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-3.5 text-sm font-medium text-white transition hover:bg-zinc-700"
                >
                  Owner Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Minimalist Footer */}
      <footer className="border-t border-zinc-200/80 bg-white/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-white">
              <QrCode className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-normal text-zinc-900">
              TableOS
            </span>
            <span className="text-xs font-normal text-zinc-500">
              · Restaurant Operating System
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium">
            <Link
              href="/login"
              className="cursor-pointer text-zinc-500 hover:text-zinc-900"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="cursor-pointer text-[#C2410C] hover:text-[#EA580C]"
            >
              Register Restaurant
            </Link>
            <Link
              href="/staff-login"
              className="cursor-pointer text-zinc-500 hover:text-zinc-900"
            >
              Staff PIN Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
