"use client";

import {
  ConciergeBell,
  CookingPot,
  HandPlatter,
  ReceiptText,
} from "lucide-react";
import { type CSSProperties, useState } from "react";
import type { GuestOrder } from "@/components/customer-menu";
import { GUEST_COPY, type GuestLang } from "@/lib/guest-copy";
import { GAMES_COPY } from "@/lib/guest-games-copy";
import { formatTaka } from "@/lib/money";
import { getOrderProgressStep } from "@/lib/order-workflow";
import { cn } from "@/lib/utils";

/** Longer orders fold away so the status of the next one stays in reach. */
const FOLD_AFTER = 6;

const SCENES = [ConciergeBell, ReceiptText, CookingPot, HandPlatter];

/** A small moving picture of where the food is. The words beside it say the same. */
function WaitingScene({ step }: { step: number }) {
  const Icon = SCENES[step];
  if (!Icon) return null;
  return (
    <span aria-hidden className={`wait-scene is-step-${step}`}>
      {step === 2 && (
        <svg viewBox="0 0 40 24" className="wait-steam">
          <path d="M10 22c-4-5 4-8 0-14" />
          <path d="M20 22c-4-5 4-8 0-14" />
          <path d="M30 22c-4-5 4-8 0-14" />
        </svg>
      )}
      <Icon key={step} className="wait-icon" strokeWidth={1.5} />
    </span>
  );
}

/** Something to talk about while the food is on its way. */
function TableTalk({
  lang,
  onOpenGames,
}: {
  lang: GuestLang;
  onOpenGames?: () => void;
}) {
  const t = GAMES_COPY[lang].talk;
  const [index, setIndex] = useState(0);
  return (
    <section className="space-y-4 rounded-2xl bg-(--surface-container) p-5">
      <h2 className="font-semibold">{t.title}</h2>
      <p
        key={index}
        aria-live="polite"
        className="talk-card type-title grid min-h-[7.5rem] content-center"
      >
        {t.questions[index]}
      </p>
      <div className="flex flex-wrap gap-3 *:flex-[1_1_11rem]">
        <button
          type="button"
          onClick={() => setIndex((index + 1) % t.questions.length)}
          className="ui-button is-primary"
        >
          {t.next}
        </button>
        {onOpenGames && (
          <button type="button" onClick={onOpenGames} className="ui-button">
            {t.games}
          </button>
        )}
      </div>
    </section>
  );
}

export function GuestOrdersPanel({
  lang,
  orders,
  onOpenMenu,
  onOpenGames,
}: {
  lang: GuestLang;
  orders: GuestOrder[];
  onOpenMenu: () => void;
  onOpenGames?: () => void;
}) {
  const t = GUEST_COPY[lang];

  if (orders.length === 0) {
    return (
      <div className="space-y-4">
        <p>{t.noOrders}</p>
        <button
          type="button"
          onClick={onOpenMenu}
          className="ui-button is-primary"
        >
          {t.openMenu}
        </button>
      </div>
    );
  }

  const waiting = orders.some((order) => {
    const step = getOrderProgressStep(order.status);
    return step >= 0 && step < 4;
  });

  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {orders.map((order) => {
          const step = getOrderProgressStep(order.status);
          const live = step >= 0 && order.status !== "SERVED";
          const lines = (
            <ul className="space-y-1">
              {order.items.map((line) => (
                <li key={line.id} className="flex justify-between gap-4">
                  <span className="min-w-0">
                    {line.quantity} × {line.nameSnapshot}
                    {line.variantNameSnapshot &&
                      ` (${line.variantNameSnapshot})`}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatTaka(Number(line.unitPriceSnapshot) * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          );

          return (
            <li
              key={order.id}
              className="space-y-4 rounded-2xl border border-(--border-subtle) bg-(--surface) p-4"
            >
              <div className={cn(live && "flex items-center gap-4")}>
                {live && <WaitingScene step={step} />}
                <div className="min-w-0">
                  <h2 className="type-small text-(--text-muted)">
                    {t.order} #{order.orderNumber}
                  </h2>
                  <p
                    className={cn(
                      "font-semibold",
                      live && "type-title font-normal!",
                      order.status === "CANCELLED" && "text-(--danger-text)",
                    )}
                  >
                    {t.status[order.status] || order.status}
                  </p>
                  {live &&
                    order.status !== "READY" &&
                    order.estimatedPrepMins && (
                      <p className="type-small text-(--text-muted)">
                        {t.cookTime(order.estimatedPrepMins)}
                      </p>
                    )}
                </div>
              </div>

              {live && (
                <ol
                  aria-hidden
                  className="wait-steps"
                  style={{ "--done": step } as CSSProperties}
                >
                  {t.steps.map((label, index) => (
                    <li
                      key={label}
                      className={cn(
                        "type-small",
                        step >= index
                          ? "is-done font-semibold"
                          : "text-(--text-muted)",
                        step === index && "is-now",
                      )}
                    >
                      {label}
                    </li>
                  ))}
                </ol>
              )}

              {order.items.length > FOLD_AFTER ? (
                <details>
                  <summary className="min-h-11 cursor-pointer content-center font-semibold">
                    {t.dishCount(order.items.length)}
                  </summary>
                  <div className="pt-2">{lines}</div>
                </details>
              ) : (
                lines
              )}

              <p className="flex justify-between gap-4 border-t border-(--border-subtle) pt-3 font-semibold">
                <span>{t.total}</span>
                <span className="tabular-nums">
                  {formatTaka(Number(order.totalAmount))}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
      {waiting && <TableTalk lang={lang} onOpenGames={onOpenGames} />}
    </div>
  );
}
