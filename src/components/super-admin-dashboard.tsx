"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { DemoRestaurantPanel } from "@/components/demo-restaurant-panel";
import {
  ConfirmSheet,
  Field,
  Figures,
  FormSheet,
  PageTitle,
  Panel,
  useSend,
} from "@/components/ui/admin-parts";
import { Choices, Notice } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";
import { dayToEnd, endToDay, formatDay, PLAN_COPY } from "@/lib/plan-copy";
import { PLAN_IDS } from "@/lib/plans";
import type { PlanPaymentItem } from "@/lib/subscription";
import { describeLog, SUPER_COPY } from "@/lib/super-copy";
import { cn } from "@/lib/utils";

export type SuperAdminRestaurantRow = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  subscriptionPlan: "TRIAL" | "BASIC" | "PRO";
  subscriptionStatus: "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "REJECTED";
  maxTables: number;
  planEndsAt: string | null;
  /** Suspended because the plan ran out, not by hand. */
  planOver: boolean;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  staffCount: number;
  /** Made by the demo button, so it can be deleted by it too. */
  isDemo: boolean;
};

export type SuperAdminPlatformMetrics = {
  estimatedMrr: number;
  totalPaidSales: number;
  totalOrdersCount: number;
};

export type SuperAdminAuditLogRow = {
  id: string;
  action: string;
  metadata: string | null;
  actorName: string;
  targetRestaurantName: string | null;
  createdAt: string;
};

export type SuperAdminPaymentRow = PlanPaymentItem & { restaurantName: string };

type Row = SuperAdminRestaurantRow;
type Status = Row["subscriptionStatus"];
type Plan = Row["subscriptionPlan"];
type Change = Partial<
  Pick<Row, "subscriptionStatus" | "subscriptionPlan" | "maxTables" | "planEndsAt">
>;

const STATUSES: Status[] = ["ACTIVE", "PENDING_APPROVAL", "SUSPENDED", "REJECTED"];
const PAGE_SIZE = 40;
/** Below this many restaurants the whole list is quicker to read than to search. */
const SEARCH_FROM = 8;

export function SuperAdminDashboard({
  initialRestaurants,
  platformMetrics,
  auditLogs,
  payments,
}: {
  initialRestaurants: Row[];
  platformMetrics: SuperAdminPlatformMetrics;
  auditLogs: SuperAdminAuditLogRow[];
  /** Payments that wait for a check, oldest first. */
  payments: SuperAdminPaymentRow[];
}) {
  const { lang, t, say, when } = useAdmin();
  const words = SUPER_COPY[lang];
  const router = useRouter();
  const send = useSend();
  const [restaurants, setRestaurants] = useState(initialRestaurants);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status | "ALL">("ALL");
  const [plan, setPlan] = useState<Plan | "ALL">("ALL");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [busy, setBusy] = useState<string[]>([]);
  const [open, setOpen] = useState<{
    sheet: "manage" | "decline" | "suspend";
    id: string;
  } | null>(null);
  const [review, setReview] = useState<{
    payment: SuperAdminPaymentRow;
    found: boolean;
  } | null>(null);

  // Fees and the list of changes come fresh from the server after each save.
  useEffect(() => setRestaurants(initialRestaurants), [initialRestaurants]);

  const waiting = restaurants.filter((row) => row.subscriptionStatus === "PENDING_APPROVAL");
  const query = search.trim().toLowerCase();
  const shown = restaurants.filter(
    (row) =>
      (status === "ALL" || row.subscriptionStatus === status) &&
      (plan === "ALL" || row.subscriptionPlan === plan) &&
      [row.name, row.slug, row.ownerName, row.ownerEmail, row.phone].some((text) =>
        text.toLowerCase().includes(query),
      ),
  );
  const current = restaurants.find((row) => row.id === open?.id);

  /** Saves a change. Returns what went wrong, or null. */
  async function change(row: Row, body: Change, done: string): Promise<string | null> {
    const result = await send<{ restaurant: Row }>(
      "PATCH",
      `/api/super-admin/restaurants/${row.id}`,
      body,
      { 403: t.error.signedOut, 409: words.endFirst },
    );
    if (!result.data) return result.error;
    const { subscriptionStatus, subscriptionPlan, maxTables, planEndsAt, planOver } =
      result.data.restaurant;
    setRestaurants((all) =>
      all.map((item) =>
        item.id === row.id
          ? {
              ...item,
              subscriptionStatus,
              subscriptionPlan,
              maxTables,
              planEndsAt,
              planOver,
            }
          : item,
      ),
    );
    setOpen(null);
    say(done);
    router.refresh();
    return null;
  }

  async function answer({ payment, found }: NonNullable<typeof review>) {
    const result = await send(
      "POST",
      `/api/super-admin/payments/${payment.id}`,
      { found },
      { 403: t.error.signedOut, 409: words.paymentChanged },
    );
    if (result.error) return result.error;
    setReview(null);
    say(
      (found ? words.receivedDone : words.notReceivedDone)(payment.restaurantName),
    );
    router.refresh();
    return null;
  }

  async function whileBusy(id: string, action: () => Promise<string | null>) {
    setBusy((ids) => [...ids, id]);
    const failed = await action();
    if (failed) say(failed, false);
    setBusy((ids) => ids.filter((other) => other !== id));
  }

  const approve = (row: Row) =>
    change(row, { subscriptionStatus: "ACTIVE" }, words.approved(row.name));

  async function openAdmin(row: Row) {
    const result = await send<{ redirectTo?: string }>(
      "POST",
      "/api/super-admin/support-view",
      { restaurantId: row.id },
      { 403: t.error.signedOut, 409: words.notActive },
    );
    if (!result.data) return result.error;
    router.push(result.data.redirectTo || "/admin");
    router.refresh();
    return null;
  }

  async function copyLink() {
    const url = `${window.location.origin}/register`;
    try {
      await navigator.clipboard.writeText(url);
      say(words.linkCopied);
    } catch {
      say(words.linkFailed(url), false);
    }
  }

  return (
    <>
      <PageTitle title={words.title}>
        <button type="button" onClick={copyLink} className="ui-button">
          <Copy aria-hidden className="h-5 w-5" />
          {words.signupLink}
        </button>
      </PageTitle>

      {payments.length > 0 && (
        <section aria-labelledby="payments" className="mt-5">
          <h2 id="payments" className="font-semibold">
            {words.payments(payments.length)}
          </h2>
          <p className="text-(--text-muted)">{words.paymentsText}</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="flex min-w-0 flex-col rounded-[14px] border border-(--warn-text) bg-(--surface) p-4 leading-snug"
              >
                <h3 className="font-semibold">{payment.restaurantName}</h3>
                <p>
                  {words.plans[payment.plan]}, {formatTaka(payment.amount)}
                </p>
                <Details
                  lines={[
                    [
                      PLAN_COPY[lang].methods[payment.method],
                      <strong key="trx" className="select-all">
                        {payment.trxId}
                      </strong>,
                    ],
                    [words.sentFrom, payment.senderPhone],
                    [words.sentAt, when(payment.createdAt)],
                  ]}
                />
                <div className="mt-auto flex gap-2 pt-3 *:flex-1">
                  <button
                    type="button"
                    onClick={() => setReview({ payment, found: false })}
                    className="ui-button px-3!"
                  >
                    {words.notReceived}
                    <span className="sr-only">, {payment.restaurantName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReview({ payment, found: true })}
                    className="ui-button is-primary px-3!"
                  >
                    {words.received}
                    <span className="sr-only">, {payment.restaurantName}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {waiting.length > 0 && (
        <section aria-labelledby="waiting" className="mt-5">
          <h2 id="waiting" className="font-semibold">
            {words.waiting(waiting.length)}
          </h2>
          <p className="text-(--text-muted)">{words.waitingText}</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {waiting.map((row) => (
              <li
                key={row.id}
                className="flex min-w-0 flex-col rounded-[14px] border border-(--warn-text) bg-(--surface) p-4 leading-snug"
              >
                <h3 className="font-semibold">{row.name}</h3>
                <Contact row={row} />
                <div className="mt-auto flex gap-2 pt-3 *:flex-1">
                  <button
                    type="button"
                    disabled={busy.includes(row.id)}
                    onClick={() => setOpen({ sheet: "decline", id: row.id })}
                    className="ui-button px-3!"
                  >
                    {words.decline}
                    <span className="sr-only">, {row.name}</span>
                  </button>
                  <BusyButton
                    busy={busy.includes(row.id)}
                    onClick={() => whileBusy(row.id, () => approve(row))}
                    className="is-primary px-3!"
                  >
                    {words.approve}
                    <span className="sr-only">, {row.name}</span>
                  </BusyButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Figures
        className="mt-6 sm:grid-cols-3"
        items={[
          {
            label: words.active,
            value: String(
              restaurants.filter((row) => row.subscriptionStatus === "ACTIVE").length,
            ),
            note: words.ofAll(restaurants.length),
          },
          {
            label: words.fees,
            value: formatTaka(platformMetrics.estimatedMrr),
            note: words.feesNote,
          },
          {
            label: words.sales,
            value: formatTaka(platformMetrics.totalPaidSales),
            note: words.orders(platformMetrics.totalOrdersCount),
          },
        ]}
      />

      <DemoRestaurantPanel demoName={restaurants.find((row) => row.isDemo)?.name ?? null} />

      <section aria-labelledby="all" className="mt-6">
        <h2 id="all" className="font-semibold">
          {words.all}
        </h2>
        {restaurants.length === 0 ? (
          <p className="mt-2">{words.empty}</p>
        ) : (
          <>
            {restaurants.length > SEARCH_FROM && (
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  aria-label={words.search}
                  placeholder={words.search}
                  className="ui-input min-w-0 flex-[1_1_18rem]"
                />
                <select
                  aria-label={words.plan}
                  value={plan}
                  onChange={(event) => {
                    setPlan(event.target.value as Plan | "ALL");
                    setLimit(PAGE_SIZE);
                  }}
                  className="ui-input flex-[1_1_9rem] sm:max-w-44"
                >
                  <option value="ALL">{words.allPlans}</option>
                  {PLAN_IDS.map((id) => (
                    <option key={id} value={id}>
                      {words.plans[id]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Choices
              label={words.all}
              className="mt-3"
              value={status}
              onChange={(id) => {
                setStatus(id);
                setLimit(PAGE_SIZE);
              }}
              options={(["ALL", ...STATUSES] as const)
                .map((id) => ({
                  id,
                  count: restaurants.filter(
                    (row) => id === "ALL" || row.subscriptionStatus === id,
                  ).length,
                }))
                .filter(({ id, count }) => count > 0 || id === status)
                .map(({ id, count }) => ({
                  id,
                  label: `${id === "ALL" ? words.everything : words.status[id]} (${count})`,
                }))}
            />

            {shown.length === 0 ? (
              <p className="mt-5">{t.noMatch}</p>
            ) : (
              <ul className="mt-4 overflow-hidden rounded-[14px] border border-(--border-subtle) bg-(--surface)">
                {shown.slice(0, limit).map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--border-subtle) p-4 leading-snug first:border-0"
                  >
                    <div className="min-w-0 flex-[1_1_16rem]">
                      <p className="wrap-anywhere">{row.name}</p>
                      <p className="type-small wrap-anywhere text-(--text-muted)">
                        <StatusText row={row} />, {row.ownerName}
                        {row.isDemo && `, ${words.demo.tag}`}
                      </p>
                      <p className="type-small text-(--text-muted)">
                        {words.plans[row.subscriptionPlan]}, {words.tables(row.maxTables)},{" "}
                        {words.staff(row.staffCount)}
                        {row.subscriptionStatus !== "PENDING_APPROVAL" &&
                          `, ${row.planEndsAt ? words.ends(formatDay(row.planEndsAt, lang)) : words.noEnd}`}
                      </p>
                    </div>
                    <div className="flex flex-1 gap-2 *:flex-1 sm:flex-none sm:*:flex-none">
                      {row.subscriptionStatus === "ACTIVE" && (
                        <BusyButton
                          busy={busy.includes(row.id)}
                          onClick={() => whileBusy(row.id, () => openAdmin(row))}
                          className="px-3!"
                        >
                          {words.openAs}
                          <span className="sr-only">, {row.name}</span>
                        </BusyButton>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpen({ sheet: "manage", id: row.id })}
                        className="ui-button px-3!"
                      >
                        {words.manage}
                        <span className="sr-only">, {row.name}</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {shown.length > limit && (
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE_SIZE)}
                className="ui-button mt-3 w-full"
              >
                {words.showMore(Math.min(PAGE_SIZE, shown.length - limit))}
              </button>
            )}
            <p className="type-small mt-2 text-(--text-muted)">{words.openNote}</p>
          </>
        )}
      </section>

      <Panel title={words.history} className="mt-6">
        {auditLogs.length === 0 ? (
          <p className="text-(--text-muted)">{words.noHistory}</p>
        ) : (
          <ul>
            {auditLogs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-(--border-subtle) py-3 leading-snug first:border-0"
              >
                <div className="min-w-0 flex-[1_1_16rem]">
                  <p>{log.targetRestaurantName ?? words.removed}</p>
                  <p className="type-small wrap-anywhere text-(--text-muted)">
                    {describeLog(log, words)}
                  </p>
                </div>
                <p className="type-small tabular-nums text-(--text-muted) sm:text-right">
                  {when(log.createdAt)}, {words.by(log.actorName)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {review && (
        <ConfirmSheet
          title={
            review.found
              ? words.receivedTitle(formatTaka(review.payment.amount))
              : words.notReceivedTitle(review.payment.trxId)
          }
          yes={review.found ? words.received : words.notReceived}
          danger={!review.found}
          onClose={() => setReview(null)}
          onYes={() => answer(review)}
        >
          <p>
            {review.found
              ? words.receivedText(
                  review.payment.restaurantName,
                  words.plans[review.payment.plan],
                )
              : words.notReceivedText(review.payment.restaurantName)}
          </p>
          <p className="wrap-anywhere">TrxID {review.payment.trxId}</p>
        </ConfirmSheet>
      )}
      {open?.sheet === "manage" && current && (
        <ManageSheet
          row={current}
          onClose={() => setOpen(null)}
          onSave={(body) => change(current, body, words.saved(current.name))}
          onTurnOn={() => approve(current)}
          onSuspend={() => setOpen({ sheet: "suspend", id: current.id })}
        />
      )}
      {open?.sheet === "decline" && current && (
        <ConfirmSheet
          title={words.declineTitle(current.name)}
          yes={words.decline}
          onClose={() => setOpen(null)}
          onYes={() =>
            change(current, { subscriptionStatus: "REJECTED" }, words.declined(current.name))
          }
        >
          <p>{words.declineText}</p>
        </ConfirmSheet>
      )}
      {open?.sheet === "suspend" && current && (
        <ConfirmSheet
          title={words.suspendTitle(current.name)}
          yes={words.suspend}
          onClose={() => setOpen({ sheet: "manage", id: current.id })}
          onYes={() =>
            change(current, { subscriptionStatus: "SUSPENDED" }, words.suspended(current.name))
          }
        >
          <p>{words.suspendText}</p>
        </ConfirmSheet>
      )}
    </>
  );
}

function StatusText({ row }: { row: Row }) {
  const status = row.subscriptionStatus;
  const words = SUPER_COPY[useAdmin().lang];
  return (
    <span
      className={cn(
        "font-semibold",
        status === "ACTIVE" && "text-(--accent-text)",
        status === "PENDING_APPROVAL" && "text-(--warn-text)",
        status === "SUSPENDED" && "text-(--danger-text)",
      )}
    >
      {row.planOver ? words.planEnded : words.status[status]}
    </span>
  );
}

/** Who to call or write before deciding. */
function Contact({ row }: { row: Row }) {
  const { lang } = useAdmin();
  const words = SUPER_COPY[lang];
  const link =
    "inline-flex min-h-11 items-center text-(--accent-text) underline underline-offset-4 wrap-anywhere";
  const lines: [string, ReactNode][] = [
    [
      words.owner,
      <>
        {row.ownerName}
        <br />
        <a href={`mailto:${row.ownerEmail}`} className={link}>
          {row.ownerEmail}
        </a>
      </>,
    ],
    [
      words.phone,
      <a key="phone" href={`tel:${row.phone}`} className={link}>
        {row.phone}
      </a>,
    ],
    [words.address, row.address],
    [words.code, row.slug],
    [words.since, formatDay(row.createdAt, lang)],
    ...(row.subscriptionStatus === "PENDING_APPROVAL"
      ? ([[words.chosen, words.plans[row.subscriptionPlan]]] as [string, ReactNode][])
      : []),
  ];
  return <Details lines={lines} />;
}

function Details({ lines }: { lines: [string, ReactNode][] }) {
  return (
    <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1">
      {lines.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="type-small max-w-28 text-(--text-muted)">{label}</dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ManageSheet({
  row,
  onClose,
  onSave,
  onTurnOn,
  onSuspend,
}: {
  row: Row;
  onClose: () => void;
  onSave: (body: Change) => Promise<string | null>;
  onTurnOn: () => Promise<string | null>;
  onSuspend: () => void;
}) {
  const { lang, t } = useAdmin();
  const words = SUPER_COPY[lang];
  const [plan, setPlan] = useState(row.subscriptionPlan);
  const [tables, setTables] = useState(String(row.maxTables));
  const savedDay = endToDay(row.planEndsAt);
  const [endDay, setEndDay] = useState(savedDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <FormSheet
      title={row.name}
      submitLabel={t.save}
      dirty={
        plan !== row.subscriptionPlan ||
        tables !== String(row.maxTables) ||
        endDay !== savedDay
      }
      onClose={onClose}
      onSubmit={() =>
        onSave({
          subscriptionPlan: plan,
          maxTables: Number(tables),
          ...(endDay !== savedDay && {
            planEndsAt: endDay ? dayToEnd(endDay) : null,
          }),
        })
      }
    >
      <div>
        <StatusText row={row} />
        <Contact row={row} />
      </div>
      <Choices
        showLabel
        label={words.plan}
        value={plan}
        onChange={setPlan}
        options={PLAN_IDS.map((id) => ({ id, label: words.plans[id] }))}
      />
      <Field label={words.tableLimit} hint={words.tableLimitHint}>
        <input
          required
          type="number"
          inputMode="numeric"
          min={1}
          max={500}
          value={tables}
          onChange={(event) => setTables(event.target.value)}
          className="ui-input max-w-40 tabular-nums"
        />
      </Field>
      {row.subscriptionStatus !== "PENDING_APPROVAL" && (
        <Field label={words.endDate} hint={words.endDateHint}>
          <input
            type="date"
            value={endDay}
            onChange={(event) => setEndDay(event.target.value)}
            className="ui-input max-w-56 tabular-nums"
          />
        </Field>
      )}
      <div className="border-t border-(--border-subtle) pt-5">
        {error && (
          <Notice tone="danger" className="mb-3">
            {error}
          </Notice>
        )}
        {row.subscriptionStatus === "ACTIVE" || row.planOver ? (
          <button
            type="button"
            onClick={onSuspend}
            className="ui-button w-full text-(--danger-text)!"
          >
            {words.suspend}
          </button>
        ) : (
          <BusyButton
            busy={busy}
            className="w-full"
            onClick={async () => {
              setBusy(true);
              const failed = await onTurnOn();
              if (!failed) return;
              setError(failed);
              setBusy(false);
            }}
          >
            {row.subscriptionStatus === "SUSPENDED" ? words.turnOn : words.approve}
          </BusyButton>
        )}
      </div>
    </FormSheet>
  );
}
