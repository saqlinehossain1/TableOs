import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  KeyRound,
  Minus,
  QrCode,
  Receipt,
} from "lucide-react";
import Link from "next/link";
import {
  HeroInteractivePreview,
  LandingMetricsRow,
} from "@/components/landing-interactive-showcase";
import {
  LandingNavLinks,
  ScrollReveal,
  ServiceClock,
  StickyConversionBar,
} from "@/components/loamwell-scroll";
import {
  BlurFade,
  HospitalityIconCloud,
  MarqueeStrip,
} from "@/components/motion-primitives";
import {
  MagicCard,
  TypingAnimation,
} from "@/components/ui/magic-ui";
import { ThemeToggle } from "@/components/theme-toggle";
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
    <div className="flex min-h-screen flex-col bg-[#F6F5F1]/90 text-[#1C211E]">
      {/* 1. Sticky Frosted Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E1DED4] bg-[#F6F5F1]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
          <Link
            href="/"
            className="flex cursor-pointer items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D46]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2F5D46] text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a]">
              <QrCode className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#1C211E]">
              TableOS
            </span>
          </Link>

          <LandingNavLinks />

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="btn-lift inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#2F5D46] px-4 py-2.5 text-sm font-semibold text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] hover:bg-[#264B39]"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden cursor-pointer rounded-[10px] px-3.5 py-2 text-sm font-medium text-[#5F665E] transition hover:bg-[#EDEBE4] hover:text-[#1C211E] sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="btn-lift inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#2F5D46] px-4 py-2.5 text-sm font-semibold text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] hover:bg-[#264B39]"
                >
                  Register Restaurant
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Split Hero Section */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto max-w-6xl px-6 pb-12 pt-12 lg:pt-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column */}
              <BlurFade className="flex flex-col items-start gap-5 lg:col-span-6">
                <h1 className="font-display min-h-[2.05em] text-5xl font-semibold tracking-[-0.025em] leading-[0.98] text-[#1C211E] sm:text-6xl lg:text-[4.25rem]">
                  <TypingAnimation
                    prefixText="Every table connected. "
                    highlightText="Zero app downloads."
                    durationMs={34}
                    highlightClassName="text-[#2F5D46]"
                    cursorClassName="bg-[#2F5D46]"
                  />
                </h1>

                <p className="max-w-[52ch] text-lg font-normal leading-relaxed text-[#5F665E]">
                  Guests scan their table QR to open a smart 6-section dining
                  hub—browse dishes, call a waiter, unlock Wi-Fi &amp; table
                  games after confirmation, and split bills fairly with friends.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link
                    href="/register"
                    className="btn-lift inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#2F5D46] px-6 py-3.5 text-sm font-semibold text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] hover:bg-[#264B39]"
                  >
                    Start Free Trial
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/staff-login"
                    className="btn-lift inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#E1DED4] bg-[#FBFAF7] px-5 py-3.5 text-sm font-semibold text-[#1C211E]"
                  >
                    <KeyRound className="h-4 w-4 text-[#2F5D46]" />
                    Staff / Kitchen PIN Login
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-[#5F665E]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#2F5D46]" />
                    Anti-prank waiter gate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#2F5D46]" />
                    Split Bill (Equal &amp; By Item)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#2F5D46]" />
                    Paid-only 80mm Z-Report
                  </span>
                </div>
              </BlurFade>

              {/* Right Column: Interactive Role Switcher Showcase */}
              <BlurFade delayMs={120} className="lg:col-span-6">
                <HeroInteractivePreview />
              </BlurFade>
            </div>
          </div>
        </section>

        {/* Animated KPI Counters */}
        <LandingMetricsRow />

        {/* Infinite Marquee Strip */}
        <section
          aria-label="Platform capabilities ticker"
          className="border-y border-[#E1DED4] bg-[#FBFAF7]/85 py-3"
        >
          <div className="mx-auto max-w-6xl px-6">
            <MarqueeStrip items={MARQUEE_ITEMS} />
          </div>
        </section>

        {/* 3. Bento Grid Platform Showcase */}
        <section
          id="bento-features"
          className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20"
        >
          <ScrollReveal>
            <div className="max-w-[54ch]">
              <h2 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#1C211E] md:text-5xl">
                Built for every table, shift, and kitchen line.
              </h2>
              <p className="mt-3 text-base font-normal leading-relaxed text-[#5F665E]">
                Six role-isolated workspaces synchronized around a single source
                of truth—from guest QR tables to executive Z-Reports.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Bento 1: Interactive 2D Floor Map */}
            <ScrollReveal delayMs={40} className="lg:col-span-7">
              <MagicCard className="flex h-full flex-col justify-between rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-6">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1C211E]">
                    Drag tables, mark VIP &amp; Reserved, rotate QR tokens
                  </h3>
                  <p className="mt-1 text-sm font-normal leading-relaxed text-[#5F665E]">
                    Design your actual floor layout top-down. Tap any table to
                    rename, download printable QR PNGs, or monitor live bills.
                  </p>
                </div>

                <div
                  className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-[#E1DED4] bg-[#F6F5F1] p-4"
                  style={{
                    backgroundImage:
                      "radial-gradient(#d4d1c5 1px, transparent 1px)",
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
                  <div className="flex flex-col items-center justify-center rounded-full border-2 border-[#E1DED4] bg-[#FBFAF7] p-3 shadow-xs">
                    <span className="text-xs font-semibold text-[#1C211E]">
                      Table 1
                    </span>
                    <span className="text-[11px] text-[#5F665E]">2 seats</span>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#2F5D46] bg-[#E3EAE4] p-3 shadow-xs">
                    <span className="text-xs font-semibold text-[#1C211E]">
                      Table 4
                    </span>
                    <span className="mt-1 rounded-full bg-[#2F5D46] px-2 py-0.5 text-[10px] font-medium text-[#F6F5F1]">
                      Reserved
                    </span>
                  </div>
                </div>
              </MagicCard>
            </ScrollReveal>

            {/* Bento 2: Split Bill & Dependency-Locked Guest Hub */}
            <ScrollReveal delayMs={90} className="lg:col-span-5">
              <MagicCard className="flex h-full flex-col justify-between rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-6">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1C211E]">
                    Split equally or item-by-item with friends
                  </h3>
                  <p className="mt-1 text-sm font-normal leading-relaxed text-[#5F665E]">
                    Every diner pays their exact share via Cash, POS Card, or
                    bKash/Nagad TxnID while Wi-Fi &amp; reviews stay dependency-gated.
                  </p>
                </div>

                <div className="mt-5 space-y-2.5 rounded-2xl border border-[#E1DED4] bg-[#F6F5F1] p-4">
                  <div className="flex items-center justify-between rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-3.5 py-2.5 shadow-2xs">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#1C211E]">
                      <Receipt className="h-4 w-4 text-[#2F5D46]" />
                      ৳1,250 ÷ 3 Friends
                    </span>
                    <span className="rounded-lg bg-[#E3EAE4] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#2F5D46]">
                      ৳417 ea
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#2F5D46]/25 bg-[#E3EAE4]/70 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-[#1C211E]">
                      Waiter confirmed → Wi-Fi &amp; Games unlocked
                    </span>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F5D46]" />
                  </div>
                </div>
              </MagicCard>
            </ScrollReveal>

            {/* Bento 3: Connected Icon Cloud */}
            <ScrollReveal delayMs={130} className="lg:col-span-5">
              <MagicCard className="flex h-full flex-col justify-between rounded-2xl border-[#E1DED4] bg-[#FBFAF7] p-6">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1C211E]">
                    Every practical hospitality touchpoint built in
                  </h3>
                </div>
                <div className="mt-4 rounded-2xl border border-[#E1DED4] bg-[#F6F5F1] p-3">
                  <HospitalityIconCloud />
                </div>
              </MagicCard>
            </ScrollReveal>

            {/* Bento 4: Dark-Mode Kitchen Display */}
            <ScrollReveal delayMs={170} className="lg:col-span-7">
              <div className="surface-card-hover flex h-full flex-col justify-between rounded-2xl border border-[#2A312D] bg-[#1C211E] p-6 text-[#F6F5F1] shadow-[0_2px_4px_#1c211e0d,0_14px_34px_#1c211e1f]">
                <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F6F5F1]">
                      High-contrast kitchen tickets + One-Tap 86 Stock Sync
                    </h3>
                    <p className="mt-1 text-sm font-normal leading-relaxed text-[#B4BBB6]">
                      Confirmed orders arrive grouped by table with live wait
                      timers and instant Out-of-Stock sync back to guest QR menus.
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Live 4s
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-amber-500/45 bg-[#252C28] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tabular-nums text-amber-300">
                        #104 · VIP-1
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium tabular-nums text-amber-300">
                        <Clock className="h-3 w-3" />
                        12m
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#F6F5F1]">
                      2× Mutton Kacchi · 1× Mint Borhani
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/40 bg-[#252C28] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tabular-nums text-emerald-300">
                        #103 · Table 2
                      </span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Ready to Serve
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#D8DDD9]">
                      1× Butter Chicken · 2× Garlic Naan
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* 4. Sticky Scroll-Linked 3-Step Workflow (Loamwell Pattern) */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-[#E1DED4] bg-[#EDEBE4]/45 py-20 md:py-28"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid items-start gap-12 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16">
              <div className="space-y-6 lg:sticky lg:top-24">
                <div>
                  <h2 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#1C211E] md:text-5xl">
                    One service, start to settled.
                  </h2>
                  <p className="mt-3 text-base font-normal leading-relaxed text-[#5F665E]">
                    Floor staff stay in full command while guests get effortless
                    bilingual ordering, lounge games, and split checkout.
                  </p>
                </div>

                <ServiceClock targetId="how-it-works" />
              </div>

              <div className="space-y-6">
                <ScrollReveal delayMs={0}>
                  <div className="rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] p-7 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12]">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#E3EAE4] px-3 py-1 text-xs font-semibold text-[#2F5D46]">
                        Step 01 · Minute 0
                      </span>
                      <QrCode className="h-5 w-5 text-[#2F5D46]" />
                    </div>
                    <h3 className="font-display mt-4 text-2xl font-semibold text-[#1C211E]">
                      Scan QR &amp; explore the 6-section Table Hub
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#5F665E]">
                      Guests scan their table QR to browse dishes in English or
                      বাংলা, call a waiter for water or assistance, and view live
                      order status—while Wi-Fi, Mini-Games, and Reviews remain
                      safely dependency-gated.
                    </p>
                  </div>
                </ScrollReveal>

                <ScrollReveal delayMs={60}>
                  <div className="rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] p-7 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12]">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#E3EAE4] px-3 py-1 text-xs font-semibold text-[#2F5D46]">
                        Step 02 · Minute 2–12
                      </span>
                      <BadgeCheck className="h-5 w-5 text-[#2F5D46]" />
                    </div>
                    <h3 className="font-display mt-4 text-2xl font-semibold text-[#1C211E]">
                      Waiter verifies table &amp; Dark KDS fires tickets
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#5F665E]">
                      A server confirms the seated table with an estimated prep
                      time (10–30m)—blocking prank orders before they reach the
                      kitchen, unlocking guest Wi-Fi + mini-games, and syncing
                      clean tickets to the Dark-Mode KDS.
                    </p>
                  </div>
                </ScrollReveal>

                <ScrollReveal delayMs={120}>
                  <div className="rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] p-7 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12]">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#E3EAE4] px-3 py-1 text-xs font-semibold text-[#2F5D46]">
                        Step 03 · Minute 15
                      </span>
                      <BarChart3 className="h-5 w-5 text-[#2F5D46]" />
                    </div>
                    <h3 className="font-display mt-4 text-2xl font-semibold text-[#1C211E]">
                      Split bill with friends &amp; settle Z-Report
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#5F665E]">
                      Friends split bills equally or item-by-item via Cash, POS
                      Card, or bKash/Nagad TxnID. Only staff-settled PAID bills
                      feed your Day / Month / All-Time 80mm Z-Report ledger.
                    </p>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Comparison Table */}
        <section
          id="compare"
          className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20"
        >
          <ScrollReveal>
            <div className="mx-auto max-w-[54ch] text-center">
              <h2 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#1C211E] md:text-5xl">
                TableOS vs. Static QR &amp; Legacy POS
              </h2>
              <p className="mt-3 text-base font-normal leading-relaxed text-[#5F665E]">
                Designed specifically for modern dining rooms without expensive
                proprietary terminals.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={60}>
            <div className="mt-10 overflow-x-auto rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E1DED4] bg-[#EDEBE4]/50">
                    <th className="px-6 py-4 text-sm font-semibold text-[#1C211E]">
                      Hospitality Capability
                    </th>
                    <th className="px-5 py-4 text-center text-xs font-semibold text-[#5F665E]">
                      Paper / PDF Menu
                    </th>
                    <th className="px-5 py-4 text-center text-xs font-semibold text-[#5F665E]">
                      Legacy POS
                    </th>
                    <th className="bg-[#E3EAE4] px-6 py-4 text-center font-display text-lg font-semibold text-[#2F5D46]">
                      TableOS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1DED4]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-[#EDEBE4]/30">
                      <td className="px-6 py-4 font-medium text-[#1C211E]">
                        {row.feature}
                      </td>
                      <td className="px-5 py-4 text-center text-xs text-[#5F665E]">
                        <Minus className="mx-auto h-4 w-4 text-[#B5B2A8]" />
                      </td>
                      <td className="px-5 py-4 text-center text-xs font-medium text-[#5F665E]">
                        {row.legacy === false ? (
                          <Minus className="mx-auto h-4 w-4 text-[#B5B2A8]" />
                        ) : (
                          row.legacy
                        )}
                      </td>
                      <td className="bg-[#E3EAE4]/45 px-6 py-4 text-center">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2F5D46] text-[#F6F5F1]">
                          <Check className="h-4 w-4" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </section>

        {/* 6. Transparent SaaS Pricing Tiers */}
        <section
          id="pricing"
          className="scroll-mt-20 border-y border-[#E1DED4] bg-[#EDEBE4]/45 py-20 md:py-28"
        >
          <div className="mx-auto max-w-6xl px-6">
            <ScrollReveal>
              <div className="mx-auto max-w-[54ch] text-center">
                <h2 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#1C211E] md:text-5xl">
                  Start free on Trial. Scale as tables grow.
                </h2>
                <p className="mt-3 text-base font-normal leading-relaxed text-[#5F665E]">
                  Self-serve restaurant onboarding approved rapidly by the
                  TableOS team—no hardware lock-in.
                </p>
              </div>
            </ScrollReveal>

            <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
              {PRICING_TIERS.map((tier, idx) => (
                <ScrollReveal key={tier.name} delayMs={idx * 60}>
                  <div
                    className={`flex h-full flex-col justify-between rounded-2xl border p-6 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] sm:p-7 ${
                      tier.featured
                        ? "border-[#2F5D46] bg-[#FBFAF7] ring-1 ring-[#2F5D46]/25"
                        : "border-[#E1DED4] bg-[#FBFAF7]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-2xl font-semibold text-[#1C211E]">
                          {tier.name}
                        </h3>
                        {tier.featured ? (
                          <span className="rounded-full bg-[#E3EAE4] px-3 py-1 text-xs font-semibold text-[#2F5D46]">
                            Most Popular
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#EDEBE4] px-3 py-1 text-xs font-medium text-[#5F665E]">
                            {tier.tables}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-4xl font-semibold tracking-[-0.025em] tabular-nums text-[#1C211E]">
                          {tier.price}
                        </span>
                        <span className="text-sm font-normal text-[#5F665E]">
                          {tier.cadence}
                        </span>
                      </div>

                      {tier.featured && (
                        <p className="mt-1 text-xs font-semibold text-[#2F5D46]">
                          {tier.tables}
                        </p>
                      )}

                      <p className="mt-3 text-sm font-normal leading-relaxed text-[#5F665E]">
                        {tier.desc}
                      </p>

                      <ul className="mt-5 space-y-2.5 border-t border-[#E1DED4] pt-5 text-[14px] font-normal leading-relaxed text-[#1C211E]">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F5D46]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7">
                      {tier.featured ? (
                        <Link
                          href="/register"
                          className="btn-lift inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#2F5D46] py-3 text-sm font-semibold text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] hover:bg-[#264B39]"
                        >
                          {tier.cta}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <Link
                          href="/register"
                          className="btn-lift inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#E1DED4] bg-[#F6F5F1] py-3 text-sm font-semibold text-[#1C211E] hover:bg-[#EDEBE4]"
                        >
                          {tier.cta}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Bottom Conversion CTA Banner */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-2xl bg-[#1C211E] px-6 py-10 text-[#F6F5F1] shadow-[0_2px_4px_#1c211e0d,0_14px_34px_#1c211e1f] sm:px-10">
              <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-[54ch]">
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#F6F5F1] sm:text-4xl">
                    Launch TableOS across your dining floor tonight.
                  </h2>
                  <p className="mt-2 text-base font-normal leading-relaxed text-[#B4BBB6]">
                    Sign up your restaurant, upload your menu, print table QR
                    cards, and issue 4-digit PINs to waiters &amp; kitchen staff.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/register"
                    className="btn-lift inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#2F5D46] px-6 py-3.5 text-sm font-semibold text-[#F6F5F1] hover:bg-[#264B39]"
                  >
                    Register Your Restaurant
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#363F39] bg-[#252C28] px-5 py-3.5 text-sm font-semibold text-[#F6F5F1] transition hover:bg-[#2F3833]"
                  >
                    Owner Sign In
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* 8. Minimalist Footer */}
      <footer className="border-t border-[#E1DED4] bg-[#EDEBE4]/50 pb-24">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2F5D46] text-[#F6F5F1]">
              <QrCode className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-semibold text-[#1C211E]">
              TableOS
            </span>
            <span className="text-xs font-normal text-[#5F665E]">
              · Restaurant Operating System
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium">
            <Link
              href="/login"
              className="cursor-pointer text-[#5F665E] hover:text-[#1C211E]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="cursor-pointer font-semibold text-[#2F5D46] hover:text-[#264B39]"
            >
              Register Restaurant
            </Link>
            <Link
              href="/staff-login"
              className="cursor-pointer text-[#5F665E] hover:text-[#1C211E]"
            >
              Staff PIN Portal
            </Link>
          </div>
        </div>
      </footer>

      <StickyConversionBar />
    </div>
  );
}
