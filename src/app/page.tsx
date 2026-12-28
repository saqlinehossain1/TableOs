import { Check, Mail, Minus, Phone } from "lucide-react";
import Link from "next/link";
import { FloorPlan } from "@/components/landing-floor-plan";
import { BrandLogo } from "@/components/brand-logo";
import { LandingPricing } from "@/components/landing-pricing";
import { LandingHero } from "@/components/landing-hero";
import { OrderStory } from "@/components/landing-interactive-showcase";
import {
  ServiceTimeline,
  StickyConversionBar,
} from "@/components/loamwell-scroll";
import { getVerifiedSession, resolveRedirectPath } from "@/lib/auth";
import { CONTACT } from "@/lib/contact";
import "./landing-motion.css";

export const dynamic = "force-dynamic";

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
    detail: "Link a phone once, then four digits sign in. The PIN fails on any other phone.",
  },
  {
    name: "Table games",
    detail: "Seven short games to play together while the food cooks.",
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

const SECTION = "mx-auto w-full max-w-7xl px-5 sm:px-8";

function SplitBill() {
  return (
    <dl className="split-bill grid grid-cols-3 gap-3 tabular-nums">
      <div className="relative col-span-3 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-(--accent-contrast) p-5 font-semibold text-[#F6F5F1] sm:p-8">
        <dt>Bill for the table</dt>
        <dd className="text-[length:var(--type-title)] leading-tight">৳1,250</dd>
      </div>
      {["Rafi", "Nadia", "Tanvir"].map((name, index) => (
        <div
          key={name}
          className="rounded-2xl border border-(--border-subtle) bg-(--surface) p-4 sm:p-6"
        >
          <dt className="text-(--text-muted)">{name}</dt>
          <dd className="mt-1 font-semibold">{index === 2 ? "৳416" : "৳417"}</dd>
        </div>
      ))}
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
      className="landing flex min-h-dvh flex-col"
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-(--surface) px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <main id="main" className="flex-1">
        <LandingHero dashboardHref={dashboardHref} />

        <section id="demo">
          <div className={`${SECTION} pb-12 pt-20 md:pt-28 lg:pb-6`}>
            <h2 className="type-title max-w-[18ch]">
              Follow one order across the room
            </h2>
          </div>
          <OrderStory />
        </section>

        <section
          id="platform"
          className="scroll-mt-4 py-20 md:py-32"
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
                <FloorPlan />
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

        {/* The kitchen's dark tone in both themes, so the section reads its dark tokens. */}
        <section
          id="how-it-works"
          className="dark scroll-mt-4 bg-[#1C211E] py-20 text-(--text-primary) md:py-28"
        >
          <div className={SECTION}>
            <ServiceTimeline
              title="Fifteen minutes, from scan to settled bill"
              steps={STEPS}
            />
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
          className="scroll-mt-4 overflow-x-clip border-t border-(--border-subtle) py-10 md:py-28"
        >
          <div className={SECTION}>
            <h2 className="type-title max-w-[24ch]">
              Start free, then pay by the size of your floor
            </h2>
            <LandingPricing />
          </div>
        </section>

        <section
          id="contact"
          className="scroll-mt-4 border-t border-(--border-subtle) py-20 md:py-28"
        >
          <div
            className={`${SECTION} grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-16`}
          >
            <div className="lg:col-span-5">
              <h2 className="type-title max-w-[20ch]">
                Ask us before you sign up
              </h2>
              <p className="mt-4 max-w-[46ch] text-(--text-muted)">
                Tell us how many tables you have and how you take orders now. We
                will tell you which plan fits.
              </p>
            </div>
            <ul className="border-b border-(--border-subtle) lg:col-span-7">
              <li className="border-t border-(--border-subtle)">
                <a href={CONTACT.phoneHref} className="contact-row">
                  <Phone aria-hidden className="h-6 w-6 shrink-0" />
                  <span className="min-w-0">
                    <span className="type-small block text-(--text-muted)">
                      Call us
                    </span>
                    <span className="type-title block tabular-nums">
                      {CONTACT.phone}
                    </span>
                  </span>
                </a>
              </li>
              {CONTACT.emails.map((email) => (
                <li key={email} className="border-t border-(--border-subtle)">
                  <a href={`mailto:${email}`} className="contact-row">
                    <Mail aria-hidden className="h-6 w-6 shrink-0" />
                    <span className="min-w-0">
                      <span className="type-small block text-(--text-muted)">
                        Write to us
                      </span>
                      <span className="block font-semibold wrap-anywhere">
                        {email}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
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
          <BrandLogo />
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
            <Link
              href="/privacy"
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
            >
              Terms
            </Link>
          </div>
        </div>
      </footer>

      {!dashboardHref && <StickyConversionBar />}
    </div>
  );
}
