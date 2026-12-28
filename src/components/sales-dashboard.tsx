"use client";

import { Printer } from "lucide-react";
import { useRef, useState } from "react";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { useAdmin } from "@/components/admin-shell";
import {
  BarRows,
  Figures,
  PageTitle,
  Panel,
  useSend,
} from "@/components/ui/admin-parts";
import { Choices, Notice } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { formatDay } from "@/lib/admin-copy";
import { formatTaka } from "@/lib/money";
import type { RestaurantSalesReport, SalesPeriod } from "@/lib/sales-analytics";
import { cn } from "@/lib/utils";

const METHODS = ["PHYSICAL_CASH", "ONLINE_MFS", "PHYSICAL_CARD", "ONLINE_CARD"] as const;

export function SalesDashboard({
  restaurant,
  initialReport,
}: {
  restaurant: AdminRestaurantInfo;
  initialReport: RestaurantSalesReport;
}) {
  const { t, lang, when } = useAdmin();
  const words = t.sales;
  const send = useSend();
  const [report, setReport] = useState(initialReport);
  const [period, setPeriod] = useState<SalesPeriod>(initialReport.period);
  const [day, setDay] = useState(
    initialReport.period === "day"
      ? initialReport.filterValue
      : new Date().toISOString().slice(0, 10),
  );
  const [month, setMonth] = useState(
    initialReport.period === "month"
      ? initialReport.filterValue
      : new Date().toISOString().slice(0, 7),
  );
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Only the newest request may change the screen.
  const request = useRef(0);

  async function load(next: SalesPeriod, value: string) {
    const mine = ++request.current;
    setPeriod(next);
    setLoading(true);
    setFailed(false);
    const params = new URLSearchParams({ period: next });
    if (next !== "all") params.set("value", value);
    const result = await send<{ report: RestaurantSalesReport }>(
      "GET",
      `/api/admin/sales?${params}`,
    );
    if (mine !== request.current) return;
    setLoading(false);
    if (result.data) setReport(result.data.report);
    else setFailed(true);
  }

  const valueOf = (id: SalesPeriod) => (id === "day" ? day : id === "month" ? month : "");
  const shownPeriod =
    report.period === "all"
      ? words.allTime
      : report.period === "day"
        ? `${formatDay(report.filterValue, lang)} ${report.filterValue.slice(0, 4)}`
        : new Date(`${report.filterValue}-01T00:00:00Z`).toLocaleDateString(
            lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB",
            { month: "long", year: "numeric", timeZone: "UTC" },
          );
  const payments = report.recentPaidPayments;
  const nothingPaid = payments.length === 0;

  return (
    <>
      <PageTitle title={t.nav.sales} note={words.paidOnly}>
        <button
          type="button"
          disabled={
            loading ||
            (nothingPaid && report.unpaid.count === 0)
          }
          onClick={() => window.print()}
          className="ui-button"
        >
          <Printer aria-hidden className="h-5 w-5" />
          {words.print}
        </button>
      </PageTitle>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 print:hidden">
        <Choices
          label={words.period}
          value={period}
          onChange={(id) => void load(id, valueOf(id))}
          options={[
            { id: "day", label: words.day },
            { id: "month", label: words.month },
            { id: "all", label: words.allTime },
          ]}
        />
        {period !== "all" && (
          <input
            key={period}
            type={period === "day" ? "date" : "month"}
            aria-label={period === "day" ? words.pickDay : words.pickMonth}
            value={valueOf(period)}
            onChange={(event) => {
              const value = event.target.value;
              if (!value) return;
              if (period === "day") setDay(value);
              else setMonth(value);
              void load(period, value);
            }}
            className="ui-input w-auto! max-w-full"
          />
        )}
        {loading && <ButtonSpinner className="h-5 w-5" />}
      </div>

      {failed && (
        <Notice tone="danger" className="mt-4 print:hidden">
          <p>{words.failed}</p>
          <button
            type="button"
            onClick={() => void load(period, valueOf(period))}
            className="min-h-11 font-semibold underline underline-offset-4"
          >
            {words.retry}
          </button>
        </Notice>
      )}

      <div aria-busy={loading} className={cn(loading && "opacity-60")}>
        <div className="hidden pb-4 print:block">
          <p className="font-semibold">{restaurant.name}</p>
          <p>{words.report}</p>
        </div>
        <h2 aria-live="polite" className="mt-5 font-semibold">
          {shownPeriod}
        </h2>

        <Figures
          className="mt-2 sm:grid-cols-3"
          items={[
            { label: words.total, value: formatTaka(report.totalSales) },
            {
              label: words.bills,
              value: report.paidTransactionsCount.toLocaleString("en-IN"),
            },
            { label: words.average, value: formatTaka(report.averageTicket) },
          ]}
        />

        {nothingPaid ? (
          <p className="mt-6">{words.empty}</p>
        ) : (
          <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
            <Panel
              title={words.methods}
              className={cn(report.dailyTrend.length < 2 && "md:col-span-2")}
            >
              <BarRows
                rows={METHODS.filter(
                  (id) =>
                    report.byMethod[id].count > 0 || report.byMethod[id].total !== 0,
                ).map(
                  (id) => ({
                    key: id,
                    label: words.method[id],
                    value: report.byMethod[id].total,
                    text: formatTaka(report.byMethod[id].total),
                    note: t.bills(report.byMethod[id].count),
                  }),
                )}
              />
            </Panel>

            {report.dailyTrend.length > 1 && (
              <Panel
                title={words.trend}
                note={report.dailyTrend.length === 14 ? words.trendNote : undefined}
                className="md:row-span-2 print:hidden"
              >
                <BarRows
                  rows={report.dailyTrend.map((point) => ({
                    key: point.dateKey,
                    label: formatDay(point.dateKey, lang),
                    value: point.total,
                    text: formatTaka(point.total),
                  }))}
                />
              </Panel>
            )}

            <Panel
              title={words.payments}
              note={
                report.paidTransactionsCount > payments.length
                  ? words.paymentsNote(payments.length)
                  : undefined
              }
              className={cn(
                "print:hidden",
                report.dailyTrend.length < 2 && "md:col-span-2",
              )}
            >
              <ul>
                {payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-start justify-between gap-4 border-t border-(--border-subtle) py-3 leading-snug first:border-0"
                  >
                    <div className="min-w-0">
                      <p>
                        {payment.tableLabel}
                        {payment.amount < 0 && `, ${words.refund}`}
                      </p>
                      <p className="type-small text-(--text-muted)">
                        {words.method[payment.method] ?? payment.method}
                        {payment.gatewayRef && ` ${payment.gatewayRef}`},{" "}
                        {payment.amount < 0
                          ? words.givenBy(payment.confirmedByName)
                          : words.takenBy(payment.confirmedByName)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-semibold">{formatTaka(payment.amount)}</p>
                      <p className="type-small text-(--text-muted)">
                        {when(payment.paidAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        )}

        {report.unpaid.count > 0 && (
          <Panel
            title={words.unpaid}
            note={words.unpaidNote(formatTaka(report.unpaid.total))}
            className="mt-4"
          >
            <ul>
              {report.unpaid.closings.map((closing) => (
                <li
                  key={closing.id}
                  className="flex items-start justify-between gap-4 border-t border-(--border-subtle) py-3 leading-snug first:border-0"
                >
                  <div className="min-w-0">
                    <p>{closing.tableLabel}</p>
                    <p className="type-small text-(--text-muted)">
                      {words.unpaidReason[closing.reason] ?? closing.reason},{" "}
                      {words.closedBy(closing.staffName)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="font-semibold">{formatTaka(closing.amount)}</p>
                    <p className="type-small text-(--text-muted)">
                      {when(closing.closedAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}
