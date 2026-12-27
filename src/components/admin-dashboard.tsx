"use client";

import {
  Activity,
  ArrowRight,
  Banknote,
  BarChart3,
  BellRing,
  Clock,
  Flame,
  QrCode,
  RefreshCw,
  Settings,
  ShoppingBag,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BlurFade } from "@/components/motion-primitives";
import {
  BorderBeamCard,
  MagicCard,
  NumberTicker,
} from "@/components/ui/magic-ui";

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
  kind: "ORDER" | "CALL";
  title: string;
  subtitle: string;
  status: string;
  createdAt: string;
};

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
  initialRestaurant,
  initialStaff,
  collectedRevenue = 0,
  paidPaymentsCount = 0,
  overviewMetrics = {
    totalOrders: 0,
    pendingOrders: 0,
    liveRevenue: collectedRevenue,
    avgOrderValue: 0,
  },
  salesTrend = [],
  popularDishes = [],
  liveFeed = [],
}: {
  userName: string;
  initialRestaurant: AdminRestaurantInfo;
  initialStaff: StaffItem[];
  recentReviews?: AdminReviewItem[];
  collectedRevenue?: number;
  paidPaymentsCount?: number;
  overviewMetrics?: AdminOverviewMetrics;
  salesTrend?: AdminTrendPoint[];
  popularDishes?: AdminPopularDish[];
  liveFeed?: AdminLiveFeedItem[];
  supportSession?: { impersonatorName: string };
}) {
  const router = useRouter();
  const accentColor = initialRestaurant.accentColor;
  const activeStaffCount = initialStaff.filter((s) => s.isActive).length;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-8 pb-24 md:pb-10 md:pl-28">
        {/* Top Quick Summary Strip */}
        <BlurFade>
          <div className="grid gap-4 sm:grid-cols-3">
            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Subscription Plan
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <p className="font-display text-2xl font-normal text-zinc-900">
                  {initialRestaurant.subscriptionPlan}
                </p>
                <span className="text-xs tabular-nums text-zinc-500">
                  Max {initialRestaurant.maxTables} tables
                </span>
              </div>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Active Team Members
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <p className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker value={activeStaffCount} />
                </p>
                <Link
                  href="/admin/staff"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: accentColor }}
                >
                  Manage Staff →
                </Link>
              </div>
            </MagicCard>

            <BorderBeamCard className="rounded-2xl">
              <div className="flex h-full items-center justify-between gap-3 bg-[#E3EAE4]/60 p-5">
                <div>
                  <p className="text-xs font-semibold text-[#2F5D46]">
                    Floor &amp; Menu Shortcuts
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1C211E]">
                    Update dishes or QR map
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href="/admin/menu"
                    style={{ backgroundColor: accentColor }}
                    className="btn-lift inline-flex cursor-pointer items-center gap-1 rounded-[10px] px-3 py-2 text-xs font-semibold text-[#F6F5F1] hover:brightness-95"
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    Menu
                  </Link>
                  <Link
                    href="/admin/tables"
                    style={{ color: accentColor }}
                    className="btn-lift inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-[#E1DED4] bg-[#FBFAF7] px-3 py-2 text-xs font-semibold hover:bg-[#E3EAE4]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    2D Map
                  </Link>
                </div>
              </div>
            </BorderBeamCard>
          </div>
        </BlurFade>

        {/* Live Overview KPIs: Total Orders, Live Revenue, Pending Orders, Avg Order Value */}
        <BlurFade delayMs={60}>
          <section
            aria-label="Live restaurant performance metrics"
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            <MagicCard className="rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#5F665E]">
                  Total Orders
                </p>
                <ShoppingBag className="h-4 w-4 text-[#2F5D46]" />
              </div>
              <p className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#1C211E]">
                <NumberTicker value={overviewMetrics.totalOrders} />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                All non-cancelled tickets
              </p>
            </MagicCard>

            <BorderBeamCard className="rounded-2xl">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[#5F665E]">
                    Live Revenue
                  </p>
                  <Banknote className="h-4 w-4 text-[#2F5D46]" />
                </div>
                <p className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#2F5D46]">
                  <NumberTicker
                    value={overviewMetrics.liveRevenue}
                    prefix="৳"
                  />
                </p>
                <p className="mt-1 text-xs text-[#5F665E]">
                  From {paidPaymentsCount} settled bills
                </p>
              </div>
            </BorderBeamCard>

            <MagicCard
              className={`rounded-2xl p-5 ${
                overviewMetrics.pendingOrders > 0
                  ? "border-amber-300 bg-amber-50/40 dark:bg-amber-950/20"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#5F665E]">
                  Pending Orders
                </p>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#1C211E]">
                <NumberTicker value={overviewMetrics.pendingOrders} />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                Active in Waiter / Kitchen queue
              </p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#5F665E]">
                  Avg. Order Value
                </p>
                <TrendingUp className="h-4 w-4 text-[#2F5D46]" />
              </div>
              <p className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-[#1C211E]">
                <NumberTicker
                  value={overviewMetrics.avgOrderValue}
                  prefix="৳"
                />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                Average ticket size
              </p>
            </MagicCard>
          </section>
        </BlurFade>

        {/* Sales Trend Analytics + Popular Dishes + Live Active Feed */}
        <BlurFade delayMs={100}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sales Trend Analytics Chart */}
            <section className="surface-card rounded-2xl p-6 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-[#E1DED4] pb-3.5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#2F5D46]" />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                      Sales Trend Analytics
                    </h2>
                    <p className="text-xs text-[#5F665E]">
                      7-day paid revenue overview
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/sales"
                  className="text-xs font-semibold text-[#2F5D46] hover:underline"
                >
                  Full Z-Report →
                </Link>
              </div>

              {salesTrend.every((p) => p.total === 0) ? (
                <div className="flex h-44 flex-col items-center justify-center text-center">
                  <p className="text-xs font-medium text-[#5F665E]">
                    No settled payments in the last 7 days yet.
                  </p>
                  <p className="mt-1 text-[11px] text-[#5F665E]">
                    Settled bills from Waiter Portal will appear here
                    automatically.
                  </p>
                </div>
              ) : (
                <div className="mt-6 flex h-44 items-end gap-2.5">
                  {(() => {
                    const maxVal = Math.max(
                      1,
                      ...salesTrend.map((point) => point.total),
                    );
                    return salesTrend.map((point) => {
                      const pct =
                        point.total > 0
                          ? Math.max(10, Math.round((point.total / maxVal) * 100))
                          : 4;
                      return (
                        <div
                          key={point.dateKey}
                          className="flex flex-1 flex-col items-center gap-1.5"
                        >
                          <span className="text-[11px] font-medium tabular-nums text-[#5F665E]">
                            {point.total > 0 ? `৳${point.total}` : "৳0"}
                          </span>
                          <div className="flex h-28 w-full items-end">
                            <div
                              style={{ height: `${pct}%` }}
                              title={`${point.dateKey}: ৳${point.total} (${point.count} bills)`}
                              className={`w-full rounded-t-xl transition-all ${
                                point.total > 0
                                  ? "bg-gradient-to-t from-[#264B39] to-[#4D8A6B]"
                                  : "bg-[#EDEBE4]"
                              }`}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-[#5F665E]">
                            {point.label}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </section>

            {/* Popular Dishes Small Card */}
            <section className="surface-card rounded-2xl p-6 lg:col-span-3">
              <div className="flex items-center justify-between border-b border-[#E1DED4] pb-3.5">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                    Popular Dishes
                  </h2>
                </div>
                <Link
                  href="/admin/menu"
                  className="text-xs font-semibold text-[#2F5D46] hover:underline"
                >
                  Menu
                </Link>
              </div>

              {popularDishes.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#5F665E]">
                  No dish orders recorded yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {(() => {
                    const topQty = Math.max(
                      1,
                      popularDishes[0]?.quantity || 1,
                    );
                    return popularDishes.map((dish, idx) => (
                      <div key={dish.name} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-[#1C211E]">
                            {idx + 1}. {dish.name}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-[#5F665E]">
                            {dish.quantity}× · ৳{dish.revenue}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDEBE4]">
                          <div
                            style={{
                              width: `${Math.max(12, Math.round((dish.quantity / topQty) * 100))}%`,
                            }}
                            className="h-full rounded-full bg-[#2F5D46]"
                          />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </section>

            {/* Live Active Feed Small Card */}
            <section className="surface-card rounded-2xl p-6 lg:col-span-3">
              <div className="flex items-center justify-between border-b border-[#E1DED4] pb-3.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#2F5D46]" />
                  <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                    Live Feed
                  </h2>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                </div>
                <button
                  type="button"
                  onClick={() => router.refresh()}
                  title="Refresh live feed"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2 py-1 text-[11px] font-medium text-[#5F665E] transition hover:text-[#1C211E]"
                >
                  <RefreshCw className="h-3 w-3" />
                  Sync
                </button>
              </div>

              {liveFeed.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#5F665E]">
                  No recent table or order activity yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {liveFeed.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#E1DED4] bg-[#F6F5F1] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-semibold text-[#1C211E]">
                          {item.kind === "CALL" ? (
                            <BellRing className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                          ) : (
                            <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[#2F5D46]" />
                          )}
                          <span className="truncate">{item.title}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5F665E]">
                          {item.subtitle} ·{" "}
                          {new Date(item.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#E3EAE4] px-2 py-0.5 text-[10px] font-semibold text-[#2F5D46]">
                        {item.status.replace("_", " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </BlurFade>

        {/* Dedicated Pages Quick Access Strip */}
        <BlurFade delayMs={140}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Link
              href="/admin/staff"
              className="surface-card group flex items-center justify-between gap-4 rounded-2xl p-5 transition hover:border-[#2F5D46]/40 hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#F6F5F1]"
                  style={{ backgroundColor: accentColor }}
                >
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C211E]">
                    Staff &amp; 4-Digit PINs
                  </h3>
                  <p className="text-xs text-[#5F665E]">
                    {activeStaffCount} active members · Add waiters, kitchen
                    staff &amp; manage PIN access
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5F665E] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#1C211E]" />
            </Link>

            <Link
              href="/admin/settings"
              className="surface-card group flex items-center justify-between gap-4 rounded-2xl p-5 transition hover:border-[#2F5D46]/40 hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E1DED4] bg-[#EDEBE4] text-[#1C211E]">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C211E]">
                    Restaurant Settings
                  </h3>
                  <p className="text-xs text-[#5F665E]">
                    Brand theme color, logo, guest Wi-Fi, VAT rate &amp; Google
                    Review link
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5F665E] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#1C211E]" />
            </Link>
          </div>
        </BlurFade>
      </main>
  );
}
