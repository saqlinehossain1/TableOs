"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useAdmin } from "@/components/admin-shell";
import { BarRows, Figures, PageTitle, Panel } from "@/components/ui/admin-parts";
import { BusyButton } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";

export type StaffItem = {
  id: string;
  name: string;
  role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  isActive: boolean;
  hasPin: boolean;
  pin: string | null;
  createdAt: string;
};

export type AdminReviewItem = {
  id: string;
  rating: number;
  comment: string;
  customerName: string | null;
  customerPhone: string | null;
  tableLabel: string;
  createdAt: string;
};

export type AdminOverviewMetrics = {
  totalOrders: number;
  pendingOrders: number;
  liveRevenue: number;
  avgOrderValue: number;
};

export type AdminTrendPoint = {
  dateKey: string;
  label: string;
  total: number;
  count: number;
};

export type AdminPopularDish = {
  name: string;
  quantity: number;
  revenue: number;
};

export type AdminLiveFeedItem = {
  id: string;
  tableLabel: string;
  status: string;
  createdAt: string;
} & (
  | { kind: "ORDER"; orderNumber: number; amount: number }
  | { kind: "CALL"; callType: string }
);

export type AdminRestaurantInfo = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  accentColor: string;
  logoUrl: string | null;
  wifiSsid: string | null;
  wifiPassword: string | null;
  googleReviewUrl: string | null;
  vatPercent: string;
  subscriptionPlan: "TRIAL" | "BASIC" | "PRO";
  subscriptionStatus: string;
  maxTables: number;
};

export function AdminDashboard({
  paidPaymentsCount,
  overviewMetrics,
  salesTrend,
  popularDishes,
  liveFeed,
}: {
  paidPaymentsCount: number;
  overviewMetrics: AdminOverviewMetrics;
  salesTrend: AdminTrendPoint[];
  popularDishes: AdminPopularDish[];
  liveFeed: AdminLiveFeedItem[];
}) {
  const { t, common, when } = useAdmin();
  const words = t.overview;
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const week = salesTrend.reduce((sum, day) => sum + day.total, 0);
  const weekBills = salesTrend.reduce((sum, day) => sum + day.count, 0);
  const isNew = overviewMetrics.totalOrders === 0 && liveFeed.length === 0;

  if (isNew) {
    return (
      <>
        <PageTitle title={t.nav.overview} />
        <section className="mt-6 max-w-xl">
          <h2 className="font-semibold">{words.startTitle}</h2>
          <p className="text-(--text-muted)">{words.startText}</p>
          <ul className="mt-4 space-y-2">
            {(
              [
                ["/admin/menu", words.startMenu],
                ["/admin/tables", words.startTables],
                ["/admin/staff", words.startStaff],
              ] as const
            ).map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="ui-button w-full">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </>
    );
  }

  return (
    <>
      <PageTitle title={t.nav.overview}>
        <BusyButton
          busy={refreshing}
          onClick={() => startRefresh(() => router.refresh())}
        >
          {!refreshing && <RefreshCw aria-hidden className="h-4 w-4" />}
          {words.refresh}
        </BusyButton>
      </PageTitle>

      <Figures
        className="mt-5 sm:grid-cols-2 min-[90rem]:grid-cols-4"
        items={[
          {
            label: words.open,
            value: String(overviewMetrics.pendingOrders),
            note: (
              <Link
                href="/staff"
                className="inline-flex min-h-11 items-center font-semibold text-(--accent-text) underline underline-offset-4"
              >
                {words.openLink}
              </Link>
            ),
          },
          {
            label: words.week,
            value: formatTaka(week),
            note: t.bills(weekBills),
          },
          {
            label: words.total,
            value: formatTaka(overviewMetrics.liveRevenue),
            note: t.bills(paidPaymentsCount),
          },
          {
            label: words.average,
            value: formatTaka(overviewMetrics.avgOrderValue),
            note: words.orders(overviewMetrics.totalOrders),
          },
        ]}
      />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title={words.trend}>
          {week === 0 ? (
            <p className="mt-2 text-(--text-muted)">{words.noSales}</p>
          ) : (
            <BarRows
              rows={salesTrend.map((day) => ({
                key: day.dateKey,
                label: t.days[day.label] ?? day.label,
                value: day.total,
                text: formatTaka(day.total),
              }))}
            />
          )}
        </Panel>

        <Panel title={words.recent}>
          {liveFeed.length === 0 ? (
            <p className="mt-2 text-(--text-muted)">{words.noRecent}</p>
          ) : (
            <ul>
              {liveFeed.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 border-t border-(--border-subtle) py-3 leading-snug first:border-0"
                >
                  <div className="min-w-0">
                    <p>
                      {item.tableLabel},{" "}
                      {item.kind === "ORDER"
                        ? words.order(item.orderNumber)
                        : (words.call[item.callType] ?? words.call.GENERAL)}
                    </p>
                    <p className="type-small text-(--text-muted)">
                      {item.kind === "ORDER"
                        ? (common.status[item.status] ?? item.status)
                        : (words.callStatus[item.status] ?? item.status)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {item.kind === "ORDER" && (
                      <p className="tabular-nums">{formatTaka(item.amount)}</p>
                    )}
                    <p className="type-small tabular-nums text-(--text-muted)">
                      {when(item.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={words.dishes} className="md:col-span-2">
          {popularDishes.length === 0 ? (
            <p className="mt-2 text-(--text-muted)">{words.noDishes}</p>
          ) : (
            <BarRows
              rows={popularDishes.map((dish) => ({
                key: dish.name,
                label: dish.name,
                value: dish.quantity,
                text: words.portions(dish.quantity),
              }))}
            />
          )}
        </Panel>
      </div>
    </>
  );
}
