"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatTaka } from "@/lib/money";
import { PLAN_COPY } from "@/lib/plan-copy";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const { limit } = PLAN_COPY.en;

const CARDS = [
  {
    name: "Trial",
    price: formatTaka(PLANS.TRIAL.price),
    cadence: "for 14 days",
    tables: limit("TRIAL"),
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
    name: "Pro",
    price: formatTaka(PLANS.PRO.price),
    cadence: "a month",
    tables: limit("PRO"),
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
  {
    name: "Basic",
    price: formatTaka(PLANS.BASIC.price),
    cadence: "a month",
    tables: limit("BASIC"),
    featured: false,
    cta: "Choose Basic",
    features: [
      "Menu with variants and allergens",
      "Staff PINs and waiter alerts",
      "Guest Wi-Fi and table games",
      "Daily and monthly sales summary",
    ],
  },
];

type Plan = (typeof CARDS)[number];

function PlanFeatures({ plan }: { plan: Plan }) {
  return (
    <ul className="space-y-2 lg:space-y-3">
      {plan.features.map((feature) => (
        <li key={feature} className="flex items-start gap-3 leading-snug">
          <Check
            aria-hidden
            className={cn(
              "mt-0.5 h-5 w-5 shrink-0",
              !plan.featured && "text-(--accent-text)",
            )}
          />
          {feature}
        </li>
      ))}
    </ul>
  );
}

function PlanLink({ plan, className }: { plan: Plan; className?: string }) {
  return (
    <Link
      href={`/register?plan=${plan.name.toLowerCase()}`}
      className={cn(
        plan.featured
          ? "landing-button is-light"
          : "inline-flex min-h-13 items-center justify-center rounded-[10px] border border-(--text-muted) px-6 font-semibold hover:bg-(--bg-warm)",
        className,
      )}
    >
      {plan.cta}
    </Link>
  );
}

/** Phones and tablets: three plans side by side, and the chosen one opens in front. */
function PlanPicker() {
  const [chosen, setChosen] = useState("Pro");

  return (
    <div className="plan-picker mx-auto mt-6 max-w-xl lg:hidden">
      <div
        role="radiogroup"
        aria-label="Plans"
        className="relative z-1 grid grid-cols-3 items-end gap-1.5"
      >
        {CARDS.map((plan) => (
          <label
            key={plan.name}
            className={cn("plan-tab", plan.featured && "is-featured")}
          >
            <input
              type="radio"
              name="plan"
              value={plan.name}
              checked={chosen === plan.name}
              onChange={() => setChosen(plan.name)}
              className="sr-only"
            />
            <span className="block">{plan.name}</span>
            <span className="block font-semibold leading-snug tabular-nums">
              {plan.price}
            </span>
            <span className="type-small block leading-snug!">
              {plan.cadence}
            </span>
          </label>
        ))}
      </div>
      {/* All three share one cell, so the button never moves when the plan changes. */}
      <div className="grid">
        {CARDS.map((plan) => (
          <div
            key={plan.name}
            inert={chosen !== plan.name}
            className={cn(
              "plan-panel",
              plan.featured && "is-featured on-photo",
              chosen === plan.name && "is-open",
            )}
          >
            <h3 className="sr-only">{plan.name}</h3>
            <p className="mb-4 font-semibold">{plan.tables}</p>
            <PlanFeatures plan={plan} />
            <PlanLink plan={plan} className="mt-auto w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Wide screens: the recommended plan stands in front of the other two. */
function PlanStage() {
  return (
    <div className="plan-stage mt-14 hidden lg:grid">
      {CARDS.map((plan) => (
        <div
          key={plan.name}
          className={cn("plan-card", plan.featured && "is-featured on-photo")}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">{plan.name}</h3>
            {plan.featured && (
              <span className="type-small rounded-full bg-(--photo-ink) px-3 py-1 font-semibold text-[#264b39]">
                Recommended
              </span>
            )}
          </div>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
            <span className="plan-price tabular-nums">{plan.price}</span>
            <span className="opacity-90">{plan.cadence}</span>
          </p>
          <p className="mb-6 mt-2 font-semibold">{plan.tables}</p>
          <PlanFeatures plan={plan} />
          <PlanLink plan={plan} className="mt-auto w-full" />
        </div>
      ))}
    </div>
  );
}

export function LandingPricing() {
  return (
    <>
      <PlanPicker />
      <PlanStage />
    </>
  );
}
