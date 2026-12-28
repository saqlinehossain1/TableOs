"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { AuthField, commonFailure, SubmitButton } from "@/components/auth-shell";
import { PlanChoice } from "@/components/plan-choice";
import { Notice } from "@/components/ui/app-kit";
import { AUTH_COPY } from "@/lib/auth-copy";
import { CONTACT, PAY_TO } from "@/lib/contact";
import { formatTaka } from "@/lib/money";
import { PLAN_COPY } from "@/lib/plan-copy";
import { PAID_PLAN_IDS, planForTables, type PlanId, PLANS } from "@/lib/plans";
import type { StaffLang } from "@/lib/staff-copy";
import type { PlanPaymentItem } from "@/lib/subscription";
import { planPaymentSchema } from "@/lib/validation";

const ALL_METHODS = ["BKASH", "NAGAD"] as const;
const WITH_NUMBER = ALL_METHODS.filter((id) => PAY_TO[id]);
const METHODS = WITH_NUMBER.length > 0 ? WITH_NUMBER : ALL_METHODS;

/** What the payment form needs to know about a restaurant. */
export type PlanPaymentInfo = {
  plan: PlanId;
  tableCount: number;
  payments: PlanPaymentItem[];
};

/** The owner pays by hand and writes the TrxID here. TableOS checks it. */
export function PlanPayment({
  lang,
  info: { plan: current, tableCount, payments },
}: {
  lang: StaffLang;
  info: PlanPaymentInfo;
}) {
  const t = PLAN_COPY[lang];
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const latest = payments[0];
  const waiting = latest?.status === "PENDING" ? latest : undefined;
  const needed = planForTables(tableCount);
  const [editing, setEditing] = useState(false);
  const [plan, setPlan] = useState(
    needed === "PRO" || current === "TRIAL" ? needed : current,
  );
  const [method, setMethod] = useState<(typeof ALL_METHODS)[number]>(METHODS[0]);
  const [trxId, setTrxId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [wrong, setWrong] = useState<{ trxId?: string; senderPhone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function mark(next: typeof wrong) {
    setWrong(next);
    formRef.current
      ?.querySelector<HTMLInputElement>(
        `[name="${next.trxId ? "trxId" : "senderPhone"}"]`,
      )
      ?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setWrong({});
    const body = { plan, method, trxId, senderPhone };
    const checked = planPaymentSchema.safeParse(body);
    if (!checked.success) {
      const fields = checked.error.issues.map((issue) => issue.path[0]);
      mark({
        trxId: fields.includes("trxId") ? t.error.trx : undefined,
        senderPhone: fields.includes("senderPhone") ? t.error.sender : undefined,
      });
      return;
    }

    setBusy(true);
    let status = 0;
    let text: string | undefined;
    try {
      const res = await fetch("/api/account/subscription-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      status = res.status;
      if (!res.ok) text = (await res.json()).error;
    } catch {
      // status 0 means the request never reached the server.
    }
    setBusy(false);
    if (status === 201) {
      setEditing(false);
      router.refresh();
    } else if (status === 409) mark({ trxId: t.error.used });
    else if (status === 422) setError(t.tooSmall(tableCount));
    else if (status === 401 || status === 403) setError(t.error.blocked);
    else setError(commonFailure({ status, text }, AUTH_COPY[lang]));
  }

  if (waiting && !editing) {
    return (
      <Notice>
        <p className="font-semibold">{t.waiting}</p>
        <p>
          {t.names[waiting.plan]}, {formatTaka(waiting.amount)},{" "}
          {t.methods[waiting.method]}
        </p>
        <p className="wrap-anywhere">TrxID {waiting.trxId}</p>
        <p className="mt-1">{t.waitingText}</p>
        <button
          type="button"
          onClick={() => {
            if (waiting.plan !== "TRIAL") setPlan(waiting.plan);
            setMethod(METHODS.find((id) => id === waiting.method) ?? METHODS[0]);
            setTrxId(waiting.trxId);
            setSenderPhone(waiting.senderPhone);
            setEditing(true);
          }}
          className="ui-button mt-3"
        >
          {t.fix}
        </button>
      </Notice>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-5">
      {latest?.status === "REJECTED" && (
        <Notice tone="warn">{t.notFound(latest.trxId)}</Notice>
      )}
      <PlanChoice
        lang={lang}
        label={t.choose}
        plans={PAID_PLAN_IDS}
        value={plan}
        onChange={setPlan}
        tooSmall={needed === "PRO" ? { BASIC: t.tooSmall(tableCount) } : undefined}
      />
      <fieldset>
        <legend className="mb-1 font-semibold">{t.method}</legend>
        <div className="flex gap-2 *:flex-1">
          {METHODS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={method === id}
              onClick={() => setMethod(id)}
              className="ui-choice"
            >
              {t.methods[id]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="rounded-[10px] bg-(--surface-container) px-4 py-3">
        <p>{t.send(formatTaka(PLANS[plan].price))}</p>
        <p className="mt-1">
          {PAY_TO[method] ? (
            <>
              {t.to(t.methods[method])}:{" "}
              <strong className="select-all tabular-nums">{PAY_TO[method]}</strong>
            </>
          ) : (
            <>
              {t.askNumber(t.methods[method])}{" "}
              <a
                href={CONTACT.phoneHref}
                className="inline-flex min-h-11 items-center font-semibold text-(--accent-text) underline underline-offset-4"
              >
                {CONTACT.phone}
              </a>
            </>
          )}
        </p>
      </div>
      <AuthField
        name="trxId"
        label={t.trx}
        hint={t.trxHint}
        error={wrong.trxId}
        value={trxId}
        onChange={(event) => setTrxId(event.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        maxLength={30}
        className="uppercase"
      />
      <AuthField
        name="senderPhone"
        label={t.sender}
        error={wrong.senderPhone}
        value={senderPhone}
        onChange={(event) => setSenderPhone(event.target.value)}
        type="tel"
        autoComplete="tel"
        maxLength={20}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex flex-wrap gap-3 *:flex-[1_1_12rem]">
        {editing && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="ui-button"
          >
            {t.cancel}
          </button>
        )}
        <SubmitButton busy={busy} busyLabel={t.sending}>
          {t.submit}
        </SubmitButton>
      </div>
    </form>
  );
}
