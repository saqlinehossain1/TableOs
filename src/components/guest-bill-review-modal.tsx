"use client";

import {
  Banknote,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Printer,
  Receipt,
  Star,
  Users,
  Utensils,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Notice, Stepper } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { splitAmountEqually } from "@/lib/bill-split";
import { GUEST_COPY, guestError, type GuestLang } from "@/lib/guest-copy";
import type { SessionBillSummary } from "@/lib/guest-experience";
import { formatTaka } from "@/lib/money";
import { cn } from "@/lib/utils";

const SPLIT_MODES = [
  { mode: "full", icon: Receipt },
  { mode: "equal", icon: Users },
  { mode: "items", icon: Utensils },
] as const;

const REVIEW_COPY = {
  en: {
    title: "How was your meal?",
    locked: "You can leave feedback after your first order.",
    private: "Only the restaurant sees this.",
    rating: "Rating",
    stars: (n: number) => (n === 1 ? "1 star" : `${n} stars`),
    comment: "Food and service (optional)",
    name: "Your name (optional)",
    phone: "Phone (optional)",
    submit: "Send feedback",
    failed: "Your feedback was not sent. Try again.",
    thanks: "Thank you, the restaurant has your feedback.",
    google: "Review on Google",
  },
  bn: {
    title: "খাবার কেমন লাগল?",
    locked: "প্রথম অর্ডারের পর মতামত দিতে পারবেন।",
    private: "শুধু রেস্টুরেন্ট এটা দেখবে।",
    rating: "রেটিং",
    stars: (n: number) => `${n} তারা`,
    comment: "খাবার ও সেবা নিয়ে বলুন (ঐচ্ছিক)",
    name: "আপনার নাম (ঐচ্ছিক)",
    phone: "ফোন (ঐচ্ছিক)",
    submit: "মতামত পাঠান",
    failed: "মতামত যায়নি। আবার চেষ্টা করুন।",
    thanks: "ধন্যবাদ, রেস্টুরেন্ট আপনার মতামত পেয়েছে।",
    google: "Google-এ রিভিউ দিন",
  },
};

const BILL_COPY = {
  en: {
    receipt: "Bill",
    print: "Print the bill",
    paid: "Paid",
    waiting: "Waiting for the waiter",
    left: "Left to pay",
    back: "To get back",
    backHint: "You paid for food that was cancelled. A waiter gives you the money back.",
    gaveBack: "Money back",
    payments: "Payments",
    method: {
      PHYSICAL_CASH: "Cash",
      PHYSICAL_CARD: "Card",
      ONLINE_MFS: "bKash or Nagad",
      ONLINE_CARD: "Online card",
    } as Record<string, string>,
    status: {
      PAID: "Paid",
      REQUESTED: "Waiting for the waiter",
      CANCELLED: "Cancelled",
    } as Record<string, string>,
    settled: "The bill is paid in full. Thank you.",
    allRequested: "The rest is waiting for the waiter to confirm.",
    how: "How to pay",
    modes: { full: "Whole bill", equal: "Split equally", items: "By dish" },
    people: "People",
    each: "Each person pays",
    pick: "Choose what you had",
    of: (n: number) => `of ${n}`,
    payer: "Whose share? (optional)",
    share: "This share",
    whole: "To pay",
    cash: "Cash",
    card: "Card",
    staffHint: "A waiter comes to collect cash or bring the card machine.",
    mfs: "bKash or Nagad transaction ID",
    mfsHint: "Pay first, then enter the ID from your message.",
    send: "Send",
    copy: "Copy share",
    copied: "Copied",
    failed: "The payment request was not sent. Try again.",
  },
  bn: {
    receipt: "বিল",
    print: "বিল প্রিন্ট করুন",
    paid: "দেওয়া হয়েছে",
    waiting: "ওয়েটারের অপেক্ষায়",
    left: "বাকি আছে",
    back: "ফেরত পাবেন",
    backHint: "বাতিল হওয়া খাবারের টাকা আপনি দিয়েছিলেন। ওয়েটার টাকা ফেরত দেবেন।",
    gaveBack: "টাকা ফেরত",
    payments: "পেমেন্ট",
    method: {
      PHYSICAL_CASH: "নগদ টাকা",
      PHYSICAL_CARD: "কার্ড",
      ONLINE_MFS: "বিকাশ বা নগদ অ্যাপ",
      ONLINE_CARD: "অনলাইন কার্ড",
    } as Record<string, string>,
    status: {
      PAID: "দেওয়া হয়েছে",
      REQUESTED: "ওয়েটারের অপেক্ষায়",
      CANCELLED: "বাতিল",
    } as Record<string, string>,
    settled: "পুরো বিল দেওয়া হয়ে গেছে। ধন্যবাদ।",
    allRequested: "বাকি টাকা ওয়েটারের নিশ্চিত করার অপেক্ষায়।",
    how: "কীভাবে দেবেন",
    modes: { full: "পুরো বিল", equal: "সমান ভাগ", items: "খাবার ধরে" },
    people: "কতজন",
    each: "প্রতিজন দেবেন",
    pick: "আপনি কী খেয়েছেন",
    of: (n: number) => `মোট ${n}`,
    payer: "কার ভাগ? (ঐচ্ছিক)",
    share: "এই ভাগ",
    whole: "দিতে হবে",
    cash: "নগদ টাকা",
    card: "কার্ড",
    staffHint: "ওয়েটার টাকা নিতে বা কার্ড মেশিন নিয়ে আসবেন।",
    mfs: "বিকাশ বা নগদ অ্যাপের TxnID",
    mfsHint: "আগে টাকা পাঠান, তারপর মেসেজের ID লিখুন।",
    send: "পাঠান",
    copy: "ভাগ কপি করুন",
    copied: "কপি হয়েছে",
    failed: "পেমেন্টের অনুরোধ যায়নি। আবার চেষ্টা করুন।",
  },
};

export type GuestPaymentDTO = {
  id: string;
  method: string;
  status: string;
  amount: number;
  gatewayRef: string | null;
  createdAt: string;
};

export type BillLineReference = {
  id: string;
  orderNumber: number;
  nameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: string;
  quantity: number;
};

export function GuestReviewCard({
  lang,
  slug,
  qrToken,
  sessionToken,
  locked = false,
  reviewSubmitted,
  googleReviewUrl,
  onSubmitted,
}: {
  lang: GuestLang;
  slug: string;
  qrToken: string;
  sessionToken: string;
  locked?: boolean;
  reviewSubmitted: boolean;
  googleReviewUrl: string | null;
  onSubmitted: () => void;
}) {
  const t = REVIEW_COPY[lang];
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || reviewSubmitted) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/guest/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          qrToken,
          sessionToken,
          rating,
          comment,
          customerName,
          customerPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(guestError(data.error, lang, t.failed));
        return;
      }
      onSubmitted();
    } catch {
      setError(GUEST_COPY[lang].network);
    } finally {
      setSubmitting(false);
    }
  }

  const googleLink = googleReviewUrl && (
    <a
      href={googleReviewUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="ui-button"
    >
      {t.google}
      <ExternalLink aria-hidden className="h-4 w-4" />
    </a>
  );

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-semibold">{t.title}</h2>
        {!reviewSubmitted && (
          <p className="text-(--text-muted)">{locked ? t.locked : t.private}</p>
        )}
      </div>

      {reviewSubmitted ? (
        <>
          <Notice tone="ok">{t.thanks}</Notice>
          {googleLink}
        </>
      ) : (
        !locked && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div role="group" aria-label={t.rating} className="-ml-2 flex">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={t.stars(value)}
                  aria-pressed={rating === value}
                  className="grid h-12 w-12 place-items-center rounded-lg"
                >
                  <Star
                    aria-hidden
                    className={cn(
                      "h-7 w-7",
                      value <= rating
                        ? "fill-(--accent-text) text-(--accent-text)"
                        : "text-(--border-control)",
                    )}
                  />
                </button>
              ))}
            </div>
            <label className="block">
              <span className="font-semibold">{t.comment}</span>
              <textarea
                rows={3}
                maxLength={400}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="ui-input mt-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold">{t.name}</span>
              <input
                type="text"
                autoComplete="name"
                maxLength={80}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="ui-input mt-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold">{t.phone}</span>
              <input
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="ui-input mt-2"
              />
            </label>
            {error && <Notice tone="danger">{error}</Notice>}
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="ui-button is-primary flex-1"
              >
                {submitting && <ButtonSpinner />}
                {t.submit}
              </button>
              {googleLink}
            </div>
          </form>
        )
      )}
    </section>
  );
}

export function GuestBillSplitPanel({
  lang,
  restaurantName,
  vatPercent,
  tableLabel,
  slug,
  qrToken,
  sessionToken,
  bill,
  payments,
  orderLines,
  onRefresh,
}: {
  lang: GuestLang;
  restaurantName: string;
  vatPercent: number;
  tableLabel: string;
  slug: string;
  qrToken: string;
  sessionToken: string;
  bill: SessionBillSummary;
  payments: GuestPaymentDTO[];
  orderLines: BillLineReference[];
  onRefresh: () => Promise<void>;
}) {
  const t = BILL_COPY[lang];
  const common = GUEST_COPY[lang];
  const [splitMode, setSplitMode] = useState<"full" | "equal" | "items">(
    "full",
  );
  const [friendsCount, setFriendsCount] = useState(2);
  const [selectedQtyByLine, setSelectedQtyByLine] = useState<
    Record<string, number>
  >({});
  const [payerLabel, setPayerLabel] = useState("");
  const [mfsRef, setMfsRef] = useState("");
  const [submittingMethod, setSubmittingMethod] = useState<string | null>(null);
  const [copiedSplit, setCopiedSplit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const payablePool =
    bill.availableToRequest > 0 ? bill.availableToRequest : bill.remainingDue;

  const equalShares = useMemo(
    () => splitAmountEqually(payablePool, friendsCount),
    [payablePool, friendsCount],
  );

  const itemsShare = useMemo(() => {
    let rawSub = 0;
    for (const line of orderLines) {
      const pickedQty = selectedQtyByLine[line.id] || 0;
      if (pickedQty > 0) {
        rawSub += Number(line.unitPriceSnapshot) * pickedQty;
      }
    }
    const sub = Math.round(rawSub * 100) / 100;
    const tax = Math.round(sub * (Math.max(0, vatPercent) / 100) * 100) / 100;
    const total = Math.round((sub + tax) * 100) / 100;
    return {
      sub,
      tax,
      total: Math.min(total, bill.availableToRequest),
    };
  }, [orderLines, selectedQtyByLine, vatPercent, bill.availableToRequest]);

  const targetPayAmount =
    splitMode === "full"
      ? bill.availableToRequest
      : splitMode === "equal"
        ? equalShares[0] || 0
        : itemsShare.total;

  // The last part of a bill can be smaller than one taka.
  const tooLittle =
    targetPayAmount <= 0 || targetPayAmount < Math.min(1, bill.availableToRequest);

  const targetLabel =
    splitMode === "full"
      ? payerLabel.trim()
      : splitMode === "equal"
        ? payerLabel.trim() || `Split 1/${friendsCount}`
        : payerLabel.trim() || "By-Item Share";

  async function submitPayment(
    method: "PHYSICAL_CASH" | "PHYSICAL_CARD" | "ONLINE_MFS",
  ) {
    if (submittingMethod || tooLittle) return;
    setSubmittingMethod(method);
    setError(null);
    try {
      const res = await fetch("/api/guest/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          qrToken,
          sessionToken,
          method,
          gatewayRef: method === "ONLINE_MFS" ? mfsRef.trim() : "",
          amountOverride:
            splitMode === "full" ? undefined : Number(targetPayAmount.toFixed(2)),
          payerLabel: targetLabel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(guestError(data.error, lang, t.failed));
        return;
      }
      setMfsRef("");
      setPayerLabel("");
      setSelectedQtyByLine({});
      await onRefresh();
    } catch {
      setError(common.network);
    } finally {
      setSubmittingMethod(null);
    }
  }

  async function handleCopySplit() {
    const text =
      splitMode === "equal"
        ? `${restaurantName} (${tableLabel}) · Total: ${formatTaka(bill.totalAmount)} · Split ${friendsCount} ways = ${formatTaka(equalShares[0] || 0)}/person`
        : `${restaurantName} (${tableLabel}) · My Share: ${formatTaka(targetPayAmount)} (Total Bill: ${formatTaka(bill.totalAmount)})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSplit(true);
      setTimeout(() => setCopiedSplit(false), 2000);
    } catch {
      // Ignore clipboard failure.
    }
  }

  const row = "flex justify-between gap-4";

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 hidden font-semibold print:block">
          {t.receipt}, {restaurantName}, {tableLabel}
        </h2>
        <dl className="space-y-1">
          <div className={cn(row, "text-(--text-muted)")}>
            <dt>{common.subtotal}</dt>
            <dd className="tabular-nums">{formatTaka(bill.subtotal)}</dd>
          </div>
          <div className={cn(row, "text-(--text-muted)")}>
            <dt>
              {common.vat} ({vatPercent}%)
            </dt>
            <dd className="tabular-nums">{formatTaka(bill.taxAmount)}</dd>
          </div>
          {bill.paidAmount > 0 && (
            <div className={cn(row, "text-(--text-muted)")}>
              <dt>{t.paid}</dt>
              <dd className="tabular-nums">−{formatTaka(bill.paidAmount)}</dd>
            </div>
          )}
          {bill.pendingRequestedAmount > 0 && (
            <div className={cn(row, "text-(--text-muted)")}>
              <dt>{t.waiting}</dt>
              <dd className="tabular-nums">
                −{formatTaka(bill.pendingRequestedAmount)}
              </dd>
            </div>
          )}
          <div
            className={cn(
              row,
              "border-t border-(--border-subtle) pt-3 font-semibold",
            )}
          >
            <dt>{bill.refundDue > 0 ? t.back : t.left}</dt>
            <dd className="tabular-nums">
              {formatTaka(
                bill.refundDue > 0 ? bill.refundDue : bill.availableToRequest,
              )}
            </dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-3 inline-flex min-h-11 items-center gap-2 underline underline-offset-4 print:hidden"
        >
          <Printer aria-hidden className="h-5 w-5" />
          {t.print}
        </button>
      </section>

      {bill.refundDue > 0 ? (
        <Notice>{t.backHint}</Notice>
      ) : bill.isFullyPaid ? (
        <Notice tone="ok">{t.settled}</Notice>
      ) : bill.availableToRequest > 0 ? (
        <section className="space-y-5 print:hidden">
          <div>
            <h2 className="font-semibold">{t.how}</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {SPLIT_MODES.map(({ mode, icon: ModeIcon }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={splitMode === mode}
                  onClick={() => setSplitMode(mode)}
                  className="ui-choice flex min-w-0 flex-col items-center gap-1 px-1.5! py-2.5! text-center leading-tight"
                >
                  <ModeIcon aria-hidden className="h-5 w-5 shrink-0" />
                  {t.modes[mode]}
                </button>
              ))}
            </div>
          </div>

          {splitMode === "equal" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span>{t.people}</span>
                <Stepper
                  label={t.people}
                  value={friendsCount}
                  min={2}
                  max={12}
                  onChange={setFriendsCount}
                  decreaseLabel={common.less}
                  increaseLabel={common.more}
                />
              </div>
              <p className={cn(row, "text-(--text-muted)")}>
                <span>{t.each}</span>
                <span className="tabular-nums">
                  {formatTaka(equalShares[0] || 0)}
                </span>
              </p>
            </div>
          )}

          {splitMode === "items" && (
            <div>
              <h3 className="font-semibold">{t.pick}</h3>
              <ul>
                {orderLines.map((line) => (
                  <li
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-(--border-subtle) py-3"
                  >
                    <div className="min-w-0 flex-[1_1_9rem]">
                      <p className="leading-snug">
                        {line.nameSnapshot}
                        {line.variantNameSnapshot &&
                          ` (${line.variantNameSnapshot})`}
                      </p>
                      <p className="type-small text-(--text-muted) tabular-nums">
                        {formatTaka(Number(line.unitPriceSnapshot))},{" "}
                        {t.of(line.quantity)}
                      </p>
                    </div>
                    <Stepper
                      label={`${common.quantity}, ${line.nameSnapshot}`}
                      value={selectedQtyByLine[line.id] || 0}
                      max={line.quantity}
                      onChange={(next) =>
                        setSelectedQtyByLine((prev) => ({
                          ...prev,
                          [line.id]: next,
                        }))
                      }
                      decreaseLabel={common.less}
                      increaseLabel={common.more}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {splitMode !== "full" && (
            <>
              <label className="block">
                <span className="font-semibold">{t.payer}</span>
                <input
                  type="text"
                  maxLength={40}
                  value={payerLabel}
                  onChange={(e) => setPayerLabel(e.target.value)}
                  className="ui-input mt-2"
                />
              </label>
              <button
                type="button"
                onClick={handleCopySplit}
                className="ui-button"
              >
                {copiedSplit ? (
                  <Check aria-hidden className="h-5 w-5" />
                ) : (
                  <Copy aria-hidden className="h-5 w-5" />
                )}
                <span aria-live="polite">
                  {copiedSplit ? t.copied : t.copy}
                </span>
              </button>
            </>
          )}

          <div className="space-y-3 border-t border-(--border-subtle) pt-4">
            <p className={cn(row, "font-semibold")}>
              <span>{splitMode === "full" ? t.whole : t.share}</span>
              <span className="tabular-nums">
                {formatTaka(targetPayAmount)}
              </span>
            </p>
            {error && <Notice tone="danger">{error}</Notice>}
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["PHYSICAL_CASH", t.cash, Banknote],
                  ["PHYSICAL_CARD", t.card, CreditCard],
                ] as const
              ).map(([method, label, Icon]) => (
                <button
                  key={method}
                  type="button"
                  disabled={submittingMethod !== null || tooLittle}
                  onClick={() => submitPayment(method)}
                  className="ui-button"
                >
                  {submittingMethod === method ? (
                    <ButtonSpinner />
                  ) : (
                    <Icon aria-hidden className="h-5 w-5" />
                  )}
                  {label}
                </button>
              ))}
            </div>
            <p className="type-small text-(--text-muted)">{t.staffHint}</p>
          </div>

          <div>
            <label htmlFor="mfs-ref" className="font-semibold">
              {t.mfs}
            </label>
            <p id="mfs-hint" className="type-small text-(--text-muted)">
              {t.mfsHint}
            </p>
            <div className="mt-2 flex gap-3">
              <input
                id="mfs-ref"
                type="text"
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={80}
                aria-describedby="mfs-hint"
                value={mfsRef}
                onChange={(e) => setMfsRef(e.target.value)}
                className="ui-input min-w-0 flex-1 uppercase"
              />
              <button
                type="button"
                disabled={
                  submittingMethod !== null ||
                  mfsRef.trim().length < 4 ||
                  tooLittle
                }
                onClick={() => submitPayment("ONLINE_MFS")}
                className="ui-button is-primary"
              >
                {submittingMethod === "ONLINE_MFS" && <ButtonSpinner />}
                {t.send}
              </button>
            </div>
          </div>
        </section>
      ) : bill.pendingRequestedAmount > 0 ? (
        <Notice>{t.allRequested}</Notice>
      ) : null}

      {payments.length > 0 && (
        <section className="print:hidden">
          <h2 className="font-semibold">{t.payments}</h2>
          <ul>
            {payments.map((p) => (
              <li
                key={p.id}
                className={cn(
                  row,
                  "border-b border-(--border-subtle) py-3",
                  p.status === "CANCELLED" && "text-(--text-muted)",
                )}
              >
                <div className="min-w-0">
                  <p>{t.method[p.method] || p.method}</p>
                  <p className="type-small text-(--text-muted)">
                    {p.amount < 0 ? t.gaveBack : t.status[p.status] || p.status}
                    {p.gatewayRef && `, ${p.gatewayRef}`}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums">
                  {formatTaka(p.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
