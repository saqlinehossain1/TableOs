import { Check, Crown, Minus } from "lucide-react";
import { Hind_Siliguri, Tiro_Bangla } from "next/font/google";
import Link from "next/link";
import { LandingHero, LandingLogo } from "@/components/landing-hero";
import { ProductDemo } from "@/components/landing-interactive-showcase";
import {
  ServiceClock,
  StickyConversionBar,
} from "@/components/loamwell-scroll";
import { ThemeToggle } from "@/components/theme-toggle";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Both families cover Latin, Bangla and the ৳ sign.
const tiroBangla = Tiro_Bangla({
  subsets: ["latin", "bengali"],
  weight: "400",
  variable: "--font-tiro",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-hind",
  display: "swap",
});

const ALSO_INCLUDED = [
  {
    name: "Menu in two languages",
    detail: "Guests switch between English and বাংলা on their own phone.",
  },
  {
    name: "Wi-Fi that waits",
    detail: "The password shows once the waiter has confirmed the table.",
  },
  {
    name: "Sold out in one tap",
    detail: "The kitchen marks a dish and it leaves every guest menu.",
  },
  {
    name: "Staff PINs",
    detail: "Waiters and chefs sign in to a shared tablet with four digits.",
  },
  {
    name: "Table games",
    detail: "Two short games keep guests busy while the food cooks.",
  },
  {
    name: "Private feedback",
    detail: "Guests write to you first, with a link to your Google reviews.",
  },
];

const STEPS = [
  {
    time: "Minute 0",
    title: "The guest scans and orders",
    detail:
      "The menu opens in the browser, so there is nothing to install. Guests can also call a waiter from the same page.",
  },
  {
    time: "Minutes 2 to 12",
    title: "The waiter confirms, the kitchen cooks",
    detail:
      "A waiter checks the table and sets a cooking time. Prank orders stop here, before anyone lights a stove.",
  },
  {
    time: "Minute 15",
    title: "Friends split the bill",
    detail:
      "They pay equally or by item, with cash, card, bKash or Nagad. Once staff settle the bill, it counts in your sales.",
  },
];

const COMPARISON_ROWS = [
  { feature: "Order from the table, no app", legacy: "Partial" },
  { feature: "Waiter confirms before the kitchen", legacy: null },
  { feature: "Floor map with VIP and reserved tables", legacy: "Costs extra" },
  { feature: "Split bill, equally or by item", legacy: null },
  { feature: "Kitchen screen with sold-out control", legacy: "Costs extra" },
  { feature: "Daily and monthly sales report", legacy: "Costs extra" },
];

const PRICING_TIERS = [
  {
    name: "Trial",
    price: "৳0",
    cadence: "for 14 days",
    tables: "Up to 10 tables",
    featured: false,
    cta: "Start free trial",
    features: [
      "Guest menu in English and বাংলা",
      "Waiter and kitchen screens",
      "Floor map and printable QR codes",
      "Split bill, equally or by item",
    ],
  },
  {
    name: "Basic",
    price: "৳1,500",
    cadence: "a month",
    tables: "Up to 25 tables",
    featured: false,
    cta: "Choose Basic",
    features: [
      "Menu with variants and allergens",
      "Staff PINs and waiter alerts",
      "Guest Wi-Fi and table games",
      "Daily and monthly sales summary",
    ],
  },
  {
    name: "Pro",
    price: "৳3,500",
    cadence: "a month",
    tables: "50 tables and more",
    featured: true,
    cta: "Choose Pro",
    features: [
      "Everything in Basic",
      "Full sales report, prints on 80mm paper",
      "Sold-out control from the kitchen",
      "Unlimited waiter, chef and manager PINs",
      "Private feedback and Google review link",
      "Priority onboarding",
    ],
  },
];

const SECTION = "mx-auto w-full max-w-7xl px-5 sm:px-8";

function FloorMap() {
  const table =
    "flex aspect-square flex-col items-center justify-center border-2 text-center";
  return (
    <div className="grid grid-cols-3 gap-4 rounded-2xl bg-(--surface-low) p-5 sm:gap-6 sm:p-8">
      <div
        className={`${table} rounded-xl border-amber-600 bg-(--surface) dark:border-amber-400`}
      >
        <Crown
          aria-hidden
          className="h-5 w-5 text-amber-700 dark:text-amber-300"
        />
        <span className="font-semibold">VIP-1</span>
        <span className="type-small text-(--text-muted)">8 seats</span>
      </div>
      <div
        className={`${table} rounded-full border-(--border-subtle) bg-(--surface)`}
      >
        <span className="font-semibold">Table 1</span>
        <span className="type-small text-(--text-muted)">2 seats</span>
      </div>
      <div
        className={`${table} rounded-xl border-(--accent-text) bg-(--surface-container)`}
      >
        <span className="font-semibold">Table 4</span>
        <span className="type-small">Reserved</span>
      </div>
    </div>
  );
}

function SplitBill() {
  return (
    <dl className="rounded-2xl border border-(--border-subtle) bg-(--surface) p-5 tabular-nums sm:p-8">
      {["Rafi", "Nadia", "Tanvir"].map((name, index) => (
        <div
          key={name}
          className="flex items-center justify-between gap-4 border-b border-(--border-subtle) py-3 first:pt-0"
        >
          <dt>{name}</dt>
          <dd>{index === 2 ? "৳416" : "৳417"}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between gap-4 pt-4 font-semibold">
        <dt>Bill for the table</dt>
        <dd>৳1,250</dd>
      </div>
    </dl>
  );
}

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
    <div
      className={`landing ${tiroBangla.variable} ${hindSiliguri.variable} flex min-h-dvh flex-col`}
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-(--surface) px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <main id="main" className="flex-1">
        <LandingHero dashboardHref={dashboardHref} />

        <section id="demo" className={`${SECTION} py-20 md:py-28`}>
          <h2 className="type-title mb-8 max-w-[24ch]">
            Follow one order across the room
          </h2>
          <ProductDemo />
        </section>

        <section
          id="platform"
          className="scroll-mt-4 border-t border-(--border-subtle) py-20 md:py-32"
        >
          <div className={SECTION}>
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <h2 className="type-title">Your floor, drawn the way it is</h2>
                <p className="mt-4 max-w-[46ch] text-(--text-muted)">
                  Drag tables into place, mark the VIP corner and hold a
                  reservation. Each table prints its own QR code.
                </p>
              </div>
              <div className="lg:col-span-7">
                <FloorMap />
              </div>
            </div>

            <div className="mt-20 grid items-center gap-8 lg:mt-28 lg:grid-cols-12 lg:gap-16">
              <div className="lg:order-2 lg:col-span-5 lg:col-start-8">
                <h2 className="type-title">Nobody does maths at the table</h2>
                <p className="mt-4 max-w-[46ch] text-(--text-muted)">
                  Split a bill equally or by what each person ate. Every guest
                  sees their own share before they pay.
                </p>
              </div>
              <div className="lg:order-1 lg:col-span-6">
                <SplitBill />
              </div>
            </div>

            <dl className="mt-20 grid gap-x-16 sm:grid-cols-2 lg:mt-28">
              {ALSO_INCLUDED.map((item) => (
                <div
                  key={item.name}
                  className="border-t border-(--border-subtle) py-5"
                >
                  <dt className="font-semibold">{item.name}</dt>
                  <dd className="mt-1 text-(--text-muted)">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          id="how-it-works"
          className="scroll-mt-4 bg-(--surface-low) py-20 md:py-28"
        >
          <div
            className={`${SECTION} grid items-start gap-12 lg:grid-cols-12 lg:gap-16`}
          >
            <div className="lg:sticky lg:top-16 lg:col-span-5">
              <h2 className="type-title mb-8 max-w-[18ch]">
                Fifteen minutes, from scan to settled bill
              </h2>
              <ServiceClock targetId="how-it-works" />
            </div>
            <ol className="lg:col-span-7">
              {STEPS.map((item) => (
                <li
                  key={item.title}
                  className="border-t border-[#C9C5B8] py-8 dark:border-[#3A433D]"
                >
                  <p className="type-small font-semibold text-(--accent-text)">
                    {item.time}
                  </p>
                  <h3 className="mt-2 font-semibold">{item.title}</h3>
                  <p className="mt-2 max-w-[56ch] text-(--text-muted)">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="compare" className={`${SECTION} py-20 md:py-28`}>
          <h2 className="type-title max-w-[26ch]">
            What a paper menu or an older POS leaves out
          </h2>
          <table className="mt-8 w-full table-fixed border-collapse text-left max-sm:text-[length:var(--type-small)]">
            <thead>
              <tr className="border-b border-(--border-subtle) align-bottom">
                <th scope="col" className="w-[37%] py-4 pr-3 font-medium sm:w-1/2">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col" className="px-1 py-4 text-center font-medium">
                  Paper menu
                </th>
                <th scope="col" className="px-1 py-4 text-center font-medium">
                  Older POS
                </th>
                <th
                  scope="col"
                  className="px-1 py-4 text-center font-semibold text-(--accent-text)"
                >
                  TableOS
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="border-b border-(--border-subtle)"
                >
                  <th scope="row" className="py-4 pr-3 font-normal">
                    {row.feature}
                  </th>
                  <td className="px-1 py-4 text-center text-(--text-muted)">
                    <Minus aria-hidden className="mx-auto h-5 w-5" />
                    <span className="sr-only">No</span>
                  </td>
                  <td className="px-1 py-4 text-center text-(--text-muted)">
                    {row.legacy ?? (
                      <>
                        <Minus aria-hidden className="mx-auto h-5 w-5" />
                        <span className="sr-only">No</span>
                      </>
                    )}
                  </td>
                  <td className="px-1 py-4 text-center text-(--accent-text)">
                    <Check aria-hidden className="mx-auto h-5 w-5" />
                    <span className="sr-only">Yes</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section
          id="pricing"
          className="scroll-mt-4 border-t border-(--border-subtle) py-20 md:py-28"
        >
          <div className={SECTION}>
            <h2 className="type-title max-w-[24ch]">
              Start free, then pay by the size of your floor
            </h2>
            <div className="mt-10 grid gap-10 lg:grid-cols-3 lg:gap-0">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`flex flex-col lg:p-8 ${
                    tier.featured
                      ? "rounded-2xl border border-(--accent-text) bg-(--surface) p-6"
                      : "border-t border-(--border-subtle) pt-6"
                  }`}
                >
                  <h3 className="font-semibold">{tier.name}</h3>
                  <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[length:var(--type-title)] font-semibold leading-tight tabular-nums">
                      {tier.price}
                    </span>
                    <span className="text-(--text-muted)">{tier.cadence}</span>
                  </p>
                  <p className="mt-2 font-medium">{tier.tables}</p>
                  <ul className="mb-8 mt-6 space-y-3">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3">
                        <Check
                          aria-hidden
                          className="mt-1 h-5 w-5 shrink-0 text-(--accent-text)"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/register"
                    className={
                      tier.featured
                        ? "landing-button mt-auto"
                        : "mt-auto inline-flex min-h-13 items-center justify-center rounded-[10px] border border-(--text-muted) px-6 font-semibold hover:bg-(--surface-low)"
                    }
                  >
                    {tier.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="start"
          className="on-photo bg-(--accent-contrast) py-20 text-[#F6F5F1] md:py-28"
        >
          <div
            className={`${SECTION} flex flex-col gap-8 md:flex-row md:items-end md:justify-between`}
          >
            <div>
              <h2 className="type-title">Put a QR code on every table</h2>
              <p className="mt-4 max-w-[50ch]">
                Add your menu, print the codes and give your staff their PINs.
                We review each new restaurant before it opens.
              </p>
            </div>
            <Link
              href={dashboardHref ?? "/register"}
              className="landing-button is-light"
            >
              {dashboardHref ? "Open dashboard" : "Start free trial"}
            </Link>
          </div>
        </section>
      </main>

      <footer id="footer">
        <div
          className={`${SECTION} flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between`}
        >
          <LandingLogo />
          <div className="type-small flex flex-wrap items-center gap-x-6 gap-y-2 font-medium">
            <Link
              href="/login"
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
            <Link
              href="/staff-login"
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
            >
              Staff login
            </Link>
            <ThemeToggle className="h-11 w-11" />
          </div>
        </div>
      </footer>

      {!dashboardHref && <StickyConversionBar />}
    </div>
  );
}
