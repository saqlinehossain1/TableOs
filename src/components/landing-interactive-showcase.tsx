"use client";

import { BellRing, Check, Clock, Lock, Receipt, UtensilsCrossed } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-xl border border-(--border-subtle) bg-(--surface) p-4";
const CHIP =
  "type-small inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium";

function GuestPanel() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className={cn(CARD, "flex flex-col gap-4")}>
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">Spice Garden Dhaka</p>
          <span className={cn(CHIP, "bg-(--surface-low)")}>Table VIP-1</span>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-(--accent-contrast) p-4 text-[#F6F5F1]">
          <UtensilsCrossed aria-hidden className="h-5 w-5 shrink-0" />
          <p className="font-semibold">Menu and order</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-start gap-2">
            <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-(--text-muted)" />
            <p className="type-small">
              Guest Wi-Fi
              <span className="block text-(--text-muted)">
                Opens after the waiter confirms
              </span>
            </p>
          </div>
          <div className="flex items-start gap-2">
            <BellRing aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-(--text-muted)" />
            <p className="type-small">
              Call a waiter
              <span className="block text-(--text-muted)">Water, tissue, bill</span>
            </p>
          </div>
        </div>
      </div>
      <OrderCard title="Your order" footer="Waiting for your waiter" />
    </div>
  );
}

function OrderCard({ title, footer }: { title: string; footer: string }) {
  return (
    <div className={cn(CARD, "flex flex-col justify-between gap-4")}>
      <div>
        <p className="font-semibold">{title}</p>
        <ul className="mt-3 space-y-2">
          <li>2 × Mutton Kacchi</li>
          <li>1 × Mint Borhani</li>
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border-subtle) pt-4">
        <span className="font-semibold tabular-nums">৳1,250</span>
        <span className="type-small text-(--text-muted)">{footer}</span>
      </div>
    </div>
  );
}

function WaiterPanel() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <OrderCard title="Order #104, table VIP-1" footer="Not sent to the kitchen yet" />
      <div className={cn(CARD, "flex flex-col justify-between gap-4")}>
        <div>
          <p className="font-semibold">How long will it take?</p>
          <div className="mt-3 flex flex-wrap gap-2 tabular-nums">
            <span className={cn(CHIP, "bg-(--surface-low)")}>10 min</span>
            <span className={cn(CHIP, "bg-(--accent-contrast) text-[#F6F5F1]")}>
              <Check aria-hidden className="h-4 w-4" />
              15 min
            </span>
            <span className={cn(CHIP, "bg-(--surface-low)")}>20 min</span>
          </div>
        </div>
        <p className="type-small flex items-center gap-2 border-t border-(--border-subtle) pt-4">
          <BellRing aria-hidden className="h-4 w-4 shrink-0 text-(--accent-text)" />
          Table 4 asked for water 12 seconds ago
        </p>
      </div>
    </div>
  );
}

function KitchenPanel() {
  return (
    <div className="grid gap-4 rounded-xl bg-[#1C211E] p-4 text-[#F6F5F1] md:grid-cols-2">
      <div className="rounded-lg bg-[#2A312D] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold tabular-nums">#104, VIP-1</p>
          <span className={cn(CHIP, "bg-amber-300/15 tabular-nums text-amber-200")}>
            <Clock aria-hidden className="h-4 w-4" />
            11 min
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          <li>2 × Mutton Kacchi</li>
          <li>1 × Mint Borhani</li>
        </ul>
        <p className="type-small mt-3 text-amber-200">Less spicy</p>
      </div>
      <div className="rounded-lg bg-[#2A312D] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold tabular-nums">#103, Table 2</p>
          <span className={cn(CHIP, "bg-emerald-300/15 text-emerald-200")}>
            <Check aria-hidden className="h-4 w-4" />
            Ready
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          <li>1 × Butter Chicken</li>
          <li>2 × Garlic Naan</li>
        </ul>
      </div>
    </div>
  );
}

const PAYMENT_MIX = [
  { label: "Cash", share: 30, tone: "bg-[#2F5D46] dark:bg-[#78B997]" },
  { label: "Card", share: 38, tone: "bg-[#7A8F6A]" },
  { label: "bKash", share: 32, tone: "bg-[#C08A3E]" },
];

function OwnerPanel() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className={cn(CARD, "flex flex-col justify-between gap-4")}>
        <p className="font-semibold">Paid today</p>
        <p className="text-[length:var(--type-title)] font-semibold leading-tight tabular-nums">
          ৳48,650
        </p>
        <p className="type-small flex items-center gap-2 text-(--text-muted)">
          <Receipt aria-hidden className="h-4 w-4 shrink-0" />
          Only settled bills are counted
        </p>
      </div>
      <div className={CARD}>
        <p className="font-semibold">How guests paid</p>
        <div aria-hidden className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full">
          {PAYMENT_MIX.map((item) => (
            <div
              key={item.label}
              className={item.tone}
              style={{ width: `${item.share}%` }}
            />
          ))}
        </div>
        <ul className="type-small mt-4 space-y-1.5">
          {PAYMENT_MIX.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <span aria-hidden className={cn("h-3 w-3 rounded-sm", item.tone)} />
              {item.label}
              <span className="ml-auto tabular-nums">{item.share}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const TABS: { id: string; label: string; caption: string; panel: ReactNode }[] = [
  {
    id: "guest",
    label: "Guest",
    caption: "The guest scans the code on the table and orders in the browser.",
    panel: <GuestPanel />,
  },
  {
    id: "waiter",
    label: "Waiter",
    caption: "The waiter checks the table is real, sets a time and sends it on.",
    panel: <WaiterPanel />,
  },
  {
    id: "kitchen",
    label: "Kitchen",
    caption: "The ticket appears on the kitchen screen and the timer starts.",
    panel: <KitchenPanel />,
  },
  {
    id: "owner",
    label: "Owner",
    caption: "When the bill is paid, it lands in the day's sales report.",
    panel: <OwnerPanel />,
  },
];

/** One sample order, seen by each person who handles it. */
export function ProductDemo() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent) {
    const last = TABS.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="One order, four views"
        onKeyDown={handleKeyDown}
        className="grid grid-cols-4 border-b border-(--border-subtle) sm:flex sm:gap-8"
      >
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`demo-tab-${tab.id}`}
            aria-controls={`demo-panel-${tab.id}`}
            aria-selected={active === index}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            className={cn(
              "-mb-px min-h-12 cursor-pointer border-b-2 font-medium max-sm:text-[length:var(--type-small)]",
              active === index
                ? "border-(--accent-text) text-(--accent-text)"
                : "border-transparent text-(--text-muted) hover:text-(--text-primary)",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Every panel shares one grid cell, so switching never moves the page. */}
      <div className="mt-6 grid">
        {TABS.map((tab, index) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`demo-panel-${tab.id}`}
            aria-labelledby={`demo-tab-${tab.id}`}
            tabIndex={active === index ? 0 : -1}
            className={cn(
              "col-start-1 row-start-1",
              active !== index && "invisible",
            )}
          >
            <p className="mb-6 max-w-[60ch] text-(--text-muted)">{tab.caption}</p>
            {tab.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
