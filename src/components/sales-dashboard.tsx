"use client";

import {
  Banknote,
  BarChart3,
  Calendar,
  CheckCircle2,
  CreditCard,
  Printer,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useState } from "react";
import { AdminNav } from "@/components/admin-nav";
import type { AdminRestaurantInfo } from "@/components/admin-dashboard";
import { BlurFade } from "@/components/motion-primitives";
import {
  BorderBeamCard,
  MagicCard,
  NumberTicker,
} from "@/components/ui/magic-ui";
import { ButtonSpinner } from "@/components/ui/loaders";
import type {
  RestaurantSalesReport,
  SalesPeriod,
} from "@/lib/sales-analytics";

export function SalesDashboard({
  userName,
  restaurant,
  initialReport,
  supportSession,
}: {
  userName: string;
  restaurant: AdminRestaurantInfo;
  initialReport: RestaurantSalesReport;
  supportSession?: { impersonatorName: string };
}) {
  const [report, setReport] = useState<RestaurantSalesReport>(initialReport);
  const [period, setPeriod] = useState<SalesPeriod>(initialReport.period);
  const [dayValue, setDayValue] = useState(
    initialReport.period === "day"
      ? initialReport.filterValue
      : new Date().toISOString().slice(0, 10),
  );
  const [monthValue, setMonthValue] = useState(
    initialReport.period === "month"
      ? initialReport.filterValue
      : new Date().toISOString().slice(0, 7),
  );
  const [loading, setLoading] = useState(false);

  async function loadSales(nextPeriod: SalesPeriod, nextValue?: string) {
    setPeriod(nextPeriod);
    setLoading(true);
    try {
      const params = new URLSearchParams({ period: nextPeriod });
      if (nextPeriod === "day") {
        params.set("value", nextValue || dayValue);
      } else if (nextPeriod === "month") {
        params.set("value", nextValue || monthValue);
      }
      const res = await fetch(`/api/admin/sales?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setReport(data.report);
      }
    } finally {
      setLoading(false);
    }
  }

  const maxTrend = Math.max(1, ...report.dailyTrend.map((d) => d.total));
  const totalForBar = Math.max(1, report.totalSales);
  const cashPct = Math.round(
    (report.byMethod.PHYSICAL_CASH.total / totalForBar) * 100,
  );
  const cardPct = Math.round(
    ((report.byMethod.PHYSICAL_CARD.total + report.byMethod.ONLINE_CARD.total) /
      totalForBar) *
      100,
  );
  const mfsPct = Math.round(
    (report.byMethod.ONLINE_MFS.total / totalForBar) * 100,
  );

  return (
    <div className="min-h-screen bg-transparent">
      <AdminNav
        restaurantName={restaurant.name}
        restaurantSlug={restaurant.slug}
        accentColor={restaurant.accentColor}
        logoUrl={restaurant.logoUrl}
        subscriptionStatus={restaurant.subscriptionStatus}
        userName={userName}
        supportSession={supportSession}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {/* Action Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-3xl font-normal tracking-[-0.02em] text-zinc-900">
                Sales &amp; Z-Report
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Paid Orders Only
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Revenue only increments once Waiter or Staff settles a table bill
              as PAID
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Period Pill Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
              {(
                [
                  { id: "day", label: "Day" },
                  { id: "month", label: "Month" },
                  { id: "all", label: "All Time" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => void loadSales(tab.id)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    period === tab.id
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {period === "day" && (
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="date"
                  value={dayValue}
                  onChange={(e) => {
                    setDayValue(e.target.value);
                    void loadSales("day", e.target.value);
                  }}
                  className="bg-transparent text-xs tabular-nums outline-none"
                />
              </label>
            )}

            {period === "month" && (
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="month"
                  value={monthValue}
                  onChange={(e) => {
                    setMonthValue(e.target.value);
                    void loadSales("month", e.target.value);
                  }}
                  className="bg-transparent text-xs tabular-nums outline-none"
                />
              </label>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-tactile-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
            >
              {loading ? <ButtonSpinner /> : <Printer className="h-3.5 w-3.5" />}
              Print Z-Report
            </button>
          </div>
        </div>

        {/* Printable 80mm Z-Report Header */}
        <div className="hidden border-b border-dashed border-zinc-400 pb-3 text-center font-mono text-xs print:block">
          <p className="text-base font-bold">{restaurant.name}</p>
          <p>Z-REPORT ({report.period.toUpperCase()} · {report.filterValue})</p>
        </div>

        {/* 4 KPI Cards */}
        <BlurFade>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <BorderBeamCard className="rounded-2xl">
              <div className="p-5">
                <p className="text-xs font-medium text-zinc-500">
                  Paid Net Revenue
                </p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker value={report.totalSales} prefix="৳" />
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  Excludes unpaid &amp; pending bills
                </p>
              </div>
            </BorderBeamCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Settled Bills
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                <NumberTicker value={report.paidTransactionsCount} />
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Verified paid transactions
              </p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Average Ticket
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#C2410C]">
                <NumberTicker value={report.averageTicket} prefix="৳" />
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Per settled payment
              </p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Settlement Mix
              </p>
              <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                {report.totalSales > 0 && (
                  <>
                    <div
                      style={{ width: `${cashPct}%` }}
                      className="bg-emerald-500"
                    />
                    <div
                      style={{ width: `${cardPct}%` }}
                      className="bg-indigo-500"
                    />
                    <div
                      style={{ width: `${mfsPct}%` }}
                      className="bg-[#EA580C]"
                    />
                  </>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium tabular-nums">
                <span className="text-emerald-700">
                  Cash {cashPct}%
                </span>
                <span className="text-indigo-700">
                  Card {cardPct}%
                </span>
                <span className="text-[#C2410C]">
                  MFS {mfsPct}%
                </span>
              </div>
            </MagicCard>
          </section>
        </BlurFade>

        {/* Chart + Z-Report Method Breakdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="surface-card rounded-2xl p-5 lg:col-span-7 print:hidden">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#C2410C]" />
                <h3 className="text-sm font-semibold text-zinc-900">
                  Paid Sales Trend
                </h3>
              </div>
              <span className="text-xs text-zinc-500">
                Up to 14 active days
              </span>
            </div>

            {report.dailyTrend.length === 0 ? (
              <p className="py-12 text-center text-xs text-zinc-500">
                No settled payments recorded in this filter period.
              </p>
            ) : (
              <div className="mt-6 flex h-44 items-end gap-2.5">
                {report.dailyTrend.map((point) => {
                  const pct = Math.max(8, Math.round((point.total / maxTrend) * 100));
                  return (
                    <div
                      key={point.dateKey}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[11px] font-medium tabular-nums text-zinc-600">
                        ৳{point.total.toFixed(0)}
                      </span>
                      <div className="flex h-32 w-full items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t-xl bg-gradient-to-t from-[#C2410C] to-[#FB923C] transition-all"
                          title={`${point.dateKey}: ৳${point.total.toFixed(0)} (${point.count} bills)`}
                        />
                      </div>
                      <span className="text-[11px] tabular-nums text-zinc-500">
                        {point.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="surface-card rounded-2xl p-5 lg:col-span-5">
            <h3 className="border-b border-zinc-100 pb-3 text-sm font-semibold text-zinc-900">
              Z-Report Method Breakdown
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-3">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <Banknote className="h-4 w-4 text-emerald-600" />
                  Cash ({report.byMethod.PHYSICAL_CASH.count})
                </span>
                <span className="font-semibold tabular-nums text-zinc-900">
                  ৳{report.byMethod.PHYSICAL_CASH.total.toFixed(0)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-3">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                  POS / Card (
                  {report.byMethod.PHYSICAL_CARD.count +
                    report.byMethod.ONLINE_CARD.count}
                  )
                </span>
                <span className="font-semibold tabular-nums text-zinc-900">
                  ৳
                  {(
                    report.byMethod.PHYSICAL_CARD.total +
                    report.byMethod.ONLINE_CARD.total
                  ).toFixed(0)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-3">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <Smartphone className="h-4 w-4 text-pink-600" />
                  Online MFS / bKash ({report.byMethod.ONLINE_MFS.count})
                </span>
                <span className="font-semibold tabular-nums text-zinc-900">
                  ৳{report.byMethod.ONLINE_MFS.total.toFixed(0)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Settled Payments Ledger */}
        <section className="surface-card overflow-hidden rounded-2xl print:hidden">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h3 className="text-sm font-semibold text-zinc-900">
              Settled Payments Ledger ({report.recentPaidPayments.length})
            </h3>
          </div>

          {report.recentPaidPayments.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-500">
              No paid settlements match the selected {period} filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-zinc-200 bg-[#FAF8F5] font-medium text-zinc-500">
                  <tr>
                    <th className="px-5 py-3">Table</th>
                    <th className="px-5 py-3">Method &amp; Ref</th>
                    <th className="px-5 py-3">Settled By</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Paid At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {report.recentPaidPayments.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAF8F5]/60">
                      <td className="px-5 py-3 font-semibold text-zinc-900">
                        {row.tableLabel}
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-medium text-zinc-800">
                          {row.method.replace("_", " ")}
                        </span>
                        {row.gatewayRef && (
                          <span className="ml-1.5 font-mono text-[11px] text-zinc-500">
                            ({row.gatewayRef})
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-zinc-600">
                        {row.confirmedByName}
                      </td>
                      <td className="px-5 py-3 font-semibold tabular-nums text-emerald-700">
                        ৳{row.amount.toFixed(0)}
                      </td>
                      <td className="px-5 py-3 text-xs tabular-nums text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          {new Date(row.paidAt).toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
