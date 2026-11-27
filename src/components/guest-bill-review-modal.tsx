"use client";

import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
  Smartphone,
  Star,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ButtonSpinner } from "@/components/ui/loaders";
import {
  splitAmountEqually,
  type SessionBillSummary,
} from "@/lib/guest-experience";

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
  reviewSubmitted,
  googleReviewUrl,
  onSubmitted,
}: {
  lang: "en" | "bn";
  slug: string;
  qrToken: string;
  sessionToken: string;
  reviewSubmitted: boolean;
  googleReviewUrl: string | null;
  onSubmitted: () => void;
}) {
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
        setError(data.error || "Could not save review.");
        return;
      }
      onSubmitted();
    } catch {
      setError("Network error while submitting feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  if (reviewSubmitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
        <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
        <p className="mt-1.5 text-sm font-bold text-zinc-900">
          {lang === "bn"
            ? "আপনার মূল্যবান মতামতের জন্য ধন্যবাদ!"
            : "Thank you for your feedback!"}
        </p>
        {googleReviewUrl && (
          <a
            href={googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile-primary mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            {lang === "bn" ? "Google-এ রিভিউ দিন" : "Rate Us on Google Maps"}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleReviewSubmit}
      className="space-y-3 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4 text-left"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-zinc-900">
          {lang === "bn" ? "আপনার অভিজ্ঞতা কেমন ছিল?" : "How was your meal?"}
        </h3>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-500">
          <ShieldCheck className="h-3 w-3 text-emerald-600" />
          Write-only privacy
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            className="rounded-xl p-1 transition hover:scale-110"
            aria-label={`Rate ${value} stars`}
          >
            <Star
              className={`h-7 w-7 ${
                value <= rating
                  ? "fill-amber-400 text-amber-500"
                  : "text-zinc-300"
              }`}
            />
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={
          lang === "bn"
            ? "খাবার ও সার্ভিস সম্পর্কে কিছু লিখুন (ঐচ্ছিক)..."
            : "Share any feedback on food or service (optional)..."
        }
        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder={lang === "bn" ? "নাম (ঐচ্ছিক)" : "Your name (optional)"}
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
        />
        <input
          type="tel"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder={
            lang === "bn" ? "ফোন (শুধু ওনারের জন্য)" : "Phone (owner private)"
          }
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
        />
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-tactile-dark inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50"
        >
          {submitting && <ButtonSpinner />}
          {lang === "bn" ? "ফিডব্যাক পাঠান" : "Submit Feedback"}
        </button>

        {googleReviewUrl && (
          <a
            href={googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile-outline inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold"
          >
            Google
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </form>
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
  lang: "en" | "bn";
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

  const targetLabel =
    splitMode === "full"
      ? payerLabel.trim()
      : splitMode === "equal"
        ? payerLabel.trim() || `Split 1/${friendsCount}`
        : payerLabel.trim() || "By-Item Share";

  async function submitPayment(
    method: "PHYSICAL_CASH" | "PHYSICAL_CARD" | "ONLINE_MFS",
  ) {
    if (submittingMethod || targetPayAmount < 1) return;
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
        setError(data.error || "Could not submit payment request.");
        return;
      }
      setMfsRef("");
      setPayerLabel("");
      setSelectedQtyByLine({});
      await onRefresh();
    } catch {
      setError("Network error while sending payment request.");
    } finally {
      setSubmittingMethod(null);
    }
  }

  async function handleCopySplit() {
    const text =
      splitMode === "equal"
        ? `${restaurantName} (${tableLabel}) · Total: ৳${bill.totalAmount.toFixed(0)} · Split ${friendsCount} ways = ৳${(equalShares[0] || 0).toFixed(0)}/person`
        : `${restaurantName} (${tableLabel}) · My Share: ৳${targetPayAmount.toFixed(0)} (Total Bill: ৳${bill.totalAmount.toFixed(0)})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSplit(true);
      setTimeout(() => setCopiedSplit(false), 2000);
    } catch {
      // Ignore clipboard failure.
    }
  }

  return (
    <div className="surface-card space-y-4 rounded-3xl p-5">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3 print:hidden">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[#C2410C]" />
          <div>
            <h2 className="font-display text-base font-extrabold text-zinc-900">
              {lang === "bn" ? "ডিজিটাল বিল ও বিল স্প্লিট" : "Digital Bill & Split"}
            </h2>
            <p className="text-[11px] text-zinc-500">
              {restaurantName} · {tableLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200"
          title="Print receipt"
        >
          <Printer className="h-4 w-4" />
        </button>
      </div>

      {/* Receipt Summary */}
      <div className="space-y-2 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4 font-mono text-xs">
        <div className="flex justify-between text-zinc-600">
          <span>{lang === "bn" ? "সাবটোটাল" : "Subtotal"}</span>
          <span>৳{bill.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-zinc-600">
          <span>{lang === "bn" ? `ভ্যাট (${vatPercent}%)` : `VAT (${vatPercent}%)`}</span>
          <span>৳{bill.taxAmount.toFixed(2)}</span>
        </div>
        {bill.paidAmount > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>{lang === "bn" ? "পরিশোধিত" : "Already Paid"}</span>
            <span>-৳{bill.paidAmount.toFixed(2)}</span>
          </div>
        )}
        {bill.pendingRequestedAmount > 0 && (
          <div className="flex justify-between text-amber-700">
            <span>
              {lang === "bn" ? "ওয়েটার ভেরিফিকেশনে" : "Pending Waiter Confirm"}
            </span>
            <span>-৳{bill.pendingRequestedAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-dashed border-zinc-300 pt-2 text-base font-extrabold text-zinc-900">
          <span>{lang === "bn" ? "বাকি বিল" : "Balance Left"}</span>
          <span>৳{bill.availableToRequest.toFixed(0)}</span>
        </div>
      </div>

      {/* Existing Share / Payment Log */}
      {payments.length > 0 && (
        <div className="space-y-1.5 print:hidden">
          <p className="text-xs font-medium text-zinc-500">
            {lang === "bn" ? "পেমেন্ট ও শেয়ার স্ট্যাটাস" : "Bill Payments & Shares"}
          </p>
          {payments.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                p.status === "PAID"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : p.status === "REQUESTED"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600"
              }`}
            >
              <div className="min-w-0">
                <span className="font-bold">{p.method.replace("_", " ")}</span>
                {p.gatewayRef && (
                  <span className="ml-1.5 font-mono text-[11px] opacity-80">
                    ({p.gatewayRef})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tabular-nums">
                  ৳{p.amount.toFixed(0)}
                </span>
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium">
                  {p.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Split Calculator & Pay Controls */}
      {bill.isFullyPaid ? (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          {lang === "bn"
            ? "সম্পূর্ণ বিল পরিশোধ হয়েছে! ধন্যবাদ।"
            : "Bill settled in full. Thank you for dining with us!"}
        </div>
      ) : bill.availableToRequest > 0.5 ? (
        <div className="space-y-3 print:hidden">
          {/* Split Mode Switcher */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-1">
            {(
              [
                { id: "full", label: lang === "bn" ? "পুরো বিল" : "Full Bill" },
                { id: "equal", label: lang === "bn" ? "সমান ভাগ" : "Equal Split" },
                { id: "items", label: lang === "bn" ? "আইটেম অনুযায়ী" : "By Item" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSplitMode(mode.id)}
                className={`rounded-xl py-2 text-[11px] font-bold transition ${
                  splitMode === mode.id
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {splitMode === "equal" && (
            <div className="space-y-3 rounded-2xl border border-orange-200 bg-[#FFF7ED]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <Users className="h-4 w-4 text-[#C2410C]" />
                  {lang === "bn" ? "কতজন ভাগ করবেন?" : "Split between friends"}
                </span>
                <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setFriendsCount((n) => Math.max(2, n - 1))}
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold tabular-nums">
                    {friendsCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFriendsCount((n) => Math.min(12, n + 1))}
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] text-zinc-500">
                    {lang === "bn" ? "প্রতি জনের অংশ" : "Per person share"}
                  </p>
                  <p className="text-lg font-semibold tabular-nums text-[#C2410C]">
                    ৳{(equalShares[0] || 0).toFixed(0)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySplit}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-1.5 text-[11px] font-bold text-zinc-700"
                >
                  {copiedSplit ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedSplit ? "Copied" : "Copy Split"}
                </button>
              </div>
            </div>
          )}

          {splitMode === "items" && (
            <div className="space-y-2.5 rounded-2xl border border-orange-200 bg-[#FFF7ED]/60 p-4">
              <p className="text-xs font-bold text-zinc-800">
                {lang === "bn"
                  ? "আপনার খাওয়া আইটেমগুলো সিলেক্ট করুন:"
                  : "Pick the items for your share:"}
              </p>
              <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                {orderLines.map((line) => {
                  const picked = selectedQtyByLine[line.id] || 0;
                  return (
                    <div
                      key={line.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-zinc-900">
                          {line.nameSnapshot}
                          {line.variantNameSnapshot
                            ? ` (${line.variantNameSnapshot})`
                            : ""}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          ৳{Number(line.unitPriceSnapshot).toFixed(0)} × max{" "}
                          {line.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedQtyByLine((prev) => ({
                              ...prev,
                              [line.id]: Math.max(0, (prev[line.id] || 0) - 1),
                            }))
                          }
                          className="rounded-lg border border-zinc-200 p-1 text-zinc-700"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-bold">
                          {picked}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedQtyByLine((prev) => ({
                              ...prev,
                              [line.id]: Math.min(
                                line.quantity,
                                (prev[line.id] || 0) + 1,
                              ),
                            }))
                          }
                          className="rounded-lg border border-zinc-200 p-1 text-zinc-700"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold">
                <span>
                  {lang === "bn" ? "সিলেক্ট করা শেয়ার (+ভ্যাট)" : "My Share (incl. VAT)"}
                </span>
                <span className="text-base font-semibold tabular-nums text-[#C2410C]">
                  ৳{itemsShare.total.toFixed(0)}
                </span>
              </div>
            </div>
          )}

          {splitMode !== "full" && (
            <input
              type="text"
              value={payerLabel}
              onChange={(e) => setPayerLabel(e.target.value)}
              placeholder={
                lang === "bn"
                  ? "কার শেয়ার? যেমন: আরিফের অংশ (ঐচ্ছিক)"
                  : "Optional friend name (e.g. Arif's share)"
              }
              className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-orange-500 focus:bg-white"
            />
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          <div className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>
                {splitMode === "full"
                  ? lang === "bn"
                    ? "পরিশোধযোগ্য বিল"
                    : "Pay Full Balance"
                  : lang === "bn"
                    ? "এই শেয়ারটি পরিশোধ করুন"
                    : "Pay This Share"}
              </span>
              <span className="text-sm font-semibold tabular-nums text-zinc-900">
                ৳{targetPayAmount.toFixed(0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submittingMethod !== null || targetPayAmount < 1}
                onClick={() => submitPayment("PHYSICAL_CASH")}
                className="btn-tactile-outline inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
              >
                {submittingMethod === "PHYSICAL_CASH" ? (
                  <ButtonSpinner />
                ) : (
                  <Banknote className="h-4 w-4 text-emerald-600" />
                )}
                {lang === "bn" ? "ক্যাশ" : "Cash"}
              </button>
              <button
                type="button"
                disabled={submittingMethod !== null || targetPayAmount < 1}
                onClick={() => submitPayment("PHYSICAL_CARD")}
                className="btn-tactile-outline inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
              >
                {submittingMethod === "PHYSICAL_CARD" ? (
                  <ButtonSpinner />
                ) : (
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                )}
                {lang === "bn" ? "কার্ড (POS)" : "Card / POS"}
              </button>
            </div>

            <div className="border-t border-zinc-200 pt-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-700">
                <Smartphone className="h-3.5 w-3.5 text-pink-600" />
                {lang === "bn"
                  ? "বিকাশ / নগদ (TxnID দিন)"
                  : "bKash / Nagad MFS (Enter TxnID)"}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={mfsRef}
                  onChange={(e) => setMfsRef(e.target.value)}
                  placeholder="e.g. BKX92481"
                  className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-xs uppercase outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  disabled={
                    submittingMethod !== null ||
                    mfsRef.trim().length < 4 ||
                    targetPayAmount < 1
                  }
                  onClick={() => submitPayment("ONLINE_MFS")}
                  className="btn-tactile-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {submittingMethod === "ONLINE_MFS" && <ButtonSpinner />}
                  {lang === "bn" ? "পাঠান" : "Send Txn"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
          {lang === "bn"
            ? "বাকি পুরো বিলের পেমেন্ট রিকোয়েস্ট ওয়েটারের কাছে পাঠানো হয়েছে।"
            : "All remaining balance has already been requested for waiter confirmation."}
        </div>
      )}
    </div>
  );
}
