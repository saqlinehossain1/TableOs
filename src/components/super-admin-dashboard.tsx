"use client";

import {
  Check,
  Copy,
  Eye,
  History,
  PauseCircle,
  PlayCircle,
  QrCode,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import {
  BorderBeamCard,
  MagicCard,
  NumberTicker,
} from "@/components/ui/magic-ui";
import { LogoutButton } from "./logout-button";
import { StatusBadge } from "./status-badge";

export type SuperAdminRestaurantRow = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  subscriptionPlan: "TRIAL" | "BASIC" | "PRO";
  subscriptionStatus: "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "REJECTED";
  maxTables: number;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  staffCount: number;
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

export function SuperAdminDashboard({
  adminName,
  initialRestaurants,
  platformMetrics = { estimatedMrr: 0, totalPaidSales: 0, totalOrdersCount: 0 },
  auditLogs = [],
}: {
  adminName: string;
  initialRestaurants: SuperAdminRestaurantRow[];
  platformMetrics?: SuperAdminPlatformMetrics;
  auditLogs?: SuperAdminAuditLogRow[];
}) {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState(initialRestaurants);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [supportBusyId, setSupportBusyId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"ALL" | "TRIAL" | "BASIC" | "PRO">("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "REJECTED"
  >("ALL");

  const pendingList = restaurants.filter(
    (r) => r.subscriptionStatus === "PENDING_APPROVAL",
  );
  const activeCount = restaurants.filter(
    (r) => r.subscriptionStatus === "ACTIVE",
  ).length;
  const suspendedCount = restaurants.filter(
    (r) => r.subscriptionStatus === "SUSPENDED",
  ).length;

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((row) => {
      if (planFilter !== "ALL" && row.subscriptionPlan !== planFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && row.subscriptionStatus !== statusFilter) {
        return false;
      }
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.slug.toLowerCase().includes(q) &&
        !row.ownerEmail.toLowerCase().includes(q) &&
        !row.ownerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [restaurants, searchQuery, planFilter, statusFilter]);

  async function copySignupLink() {
    const url = `${window.location.origin}/register`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function updateRestaurant(
    id: string,
    payload: {
      subscriptionStatus?: "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "REJECTED";
      subscriptionPlan?: "TRIAL" | "BASIC" | "PRO";
      maxTables?: number;
    },
  ) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/super-admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Update failed");
        return;
      }

      setRestaurants((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                subscriptionStatus: data.restaurant.subscriptionStatus,
                subscriptionPlan: data.restaurant.subscriptionPlan,
                maxTables: data.restaurant.maxTables,
              }
            : item,
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function enterSupportView(restaurantId: string) {
    setSupportBusyId(restaurantId);
    setFeedback(null);
    try {
      const res = await fetch("/api/super-admin/support-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Could not launch Support View.");
        return;
      }
      router.push(data.redirectTo || "/admin");
      router.refresh();
    } finally {
      setSupportBusyId(null);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FAF8F5]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[640px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#EA580C]/10 via-amber-300/12 to-emerald-400/10 blur-3xl"
      />

      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="btn-tactile-dark flex h-10 w-10 items-center justify-center rounded-xl">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-zinc-900">
                  TableOS Super Admin
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.03em] text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Platform Live
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Executive Console · Signed in as{" "}
                <span className="font-semibold text-zinc-800">{adminName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={copySignupLink}
              className="btn-tactile-outline inline-flex cursor-pointer items-center gap-2 rounded-xl border-orange-200 bg-[#FFF7ED] px-3.5 py-2 text-xs font-semibold text-[#C2410C] hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Signup Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Owner Signup Link
                </>
              )}
            </button>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl space-y-7 px-6 py-8">
        {feedback && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
          >
            {feedback}
          </div>
        )}

        {/* Platform Revenue & Tenant KPIs */}
        <BlurFade>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <BorderBeamCard className="lg:col-span-2">
              <div className="p-5">
                <p className="text-xs font-medium text-zinc-500">
                  Estimated SaaS MRR
                </p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker value={platformMetrics.estimatedMrr} prefix="৳" />
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Active BASIC &amp; PRO subscriptions
                </p>
              </div>
            </BorderBeamCard>

            <MagicCard className="rounded-3xl p-5 lg:col-span-2">
              <p className="text-xs font-medium text-zinc-500">
                Platform Settled Sales (Paid)
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] tabular-nums text-emerald-700">
                <NumberTicker
                  value={platformMetrics.totalPaidSales}
                  prefix="৳"
                />
              </p>
              <p className="mt-1 text-xs tabular-nums text-zinc-500">
                Across {platformMetrics.totalOrdersCount.toLocaleString("en-US")}{" "}
                platform orders
              </p>
            </MagicCard>

            <MagicCard className="rounded-3xl p-5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.03em] text-zinc-500">
                Tenants
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-zinc-900">
                {activeCount} / {restaurants.length}
              </p>
              <p className="mt-1 text-xs tabular-nums text-zinc-400">
                {suspendedCount} suspended
              </p>
            </MagicCard>

            <MagicCard className="rounded-3xl border-amber-200 bg-[#FEF3C7]/45 p-5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.03em] text-amber-800">
                Pending Approvals
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-800">
                {pendingList.length}
              </p>
              <p className="mt-1 text-xs text-amber-700">
                Awaiting owner verification
              </p>
            </MagicCard>
          </section>
        </BlurFade>

        {/* Pending Approval Queue */}
        {pendingList.length > 0 && (
          <BlurFade delayMs={60}>
            <section className="space-y-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-zinc-900">
                  Pending Restaurant Approvals ({pendingList.length})
                </h2>
              <p className="text-xs text-zinc-500">
                Newly signed-up restaurants awaiting verification before their
                admin &amp; QR menus unlock.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pendingList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-zinc-900">
                          {item.name}
                        </h3>
                        <p className="font-mono text-xs text-zinc-500">
                          /{item.slug}
                        </p>
                      </div>
                      <StatusBadge status={item.subscriptionStatus} />
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-zinc-600">
                      <p>
                        Owner:{" "}
                        <span className="font-semibold text-zinc-900">
                          {item.ownerName}
                        </span>
                      </p>
                      <p>{item.ownerEmail}</p>
                      <p>{item.phone}</p>
                      <p className="line-clamp-1">{item.address}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2.5 border-t border-zinc-100 pt-4">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        updateRestaurant(item.id, { subscriptionStatus: "ACTIVE" })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 px-3 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-4px_rgba(22,163,74,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition hover:brightness-105 disabled:opacity-50"
                    >
                      {busyId === item.id ? (
                        <ButtonSpinner className="h-3.5 w-3.5" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Approve &amp; Activate
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        updateRestaurant(item.id, { subscriptionStatus: "REJECTED" })
                      }
                      className="btn-tactile-outline inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5 text-rose-600" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
            </section>
          </BlurFade>
        )}

        {/* All Registered Restaurants Data Table */}
        <section className="surface-card overflow-hidden rounded-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#C2410C]" />
              <h2 className="font-display text-base font-bold tracking-[-0.015em] text-zinc-900">
                All Registered Restaurants ({filteredRestaurants.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search restaurant or email..."
                  className="rounded-xl border border-zinc-200 bg-[#FAF8F5] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>
              <select
                aria-label="Filter by plan"
                value={planFilter}
                onChange={(e) =>
                  setPlanFilter(
                    e.target.value as "ALL" | "TRIAL" | "BASIC" | "PRO",
                  )
                }
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700"
              >
                <option value="ALL">All Plans</option>
                <option value="TRIAL">TRIAL</option>
                <option value="BASIC">BASIC</option>
                <option value="PRO">PRO</option>
              </select>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as
                      | "ALL"
                      | "PENDING_APPROVAL"
                      | "ACTIVE"
                      | "SUSPENDED"
                      | "REJECTED",
                  )
                }
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PENDING_APPROVAL">Pending</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          {filteredRestaurants.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500">
              No restaurants match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#FAF8F5] text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-5 py-3">Restaurant</th>
                    <th className="px-5 py-3">Owner &amp; Contact</th>
                    <th className="px-5 py-3">Plan Tier</th>
                    <th className="px-5 py-3">Staff</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Kill-Switch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredRestaurants.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAF8F5]/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-zinc-900">{row.name}</p>
                        <p className="font-mono text-xs text-zinc-500">
                          /{row.slug}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-600">
                        <p className="font-semibold text-zinc-800">
                          {row.ownerName}
                        </p>
                        <p>{row.ownerEmail}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Plan for ${row.name}`}
                          disabled={busyId === row.id}
                          value={row.subscriptionPlan}
                          onChange={(e) =>
                            updateRestaurant(row.id, {
                              subscriptionPlan: e.target.value as
                                | "TRIAL"
                                | "BASIC"
                                | "PRO",
                            })
                          }
                          className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700"
                        >
                          <option value="TRIAL">TRIAL</option>
                          <option value="BASIC">BASIC</option>
                          <option value="PRO">PRO</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-zinc-600">
                        {row.staffCount}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={row.subscriptionStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {row.subscriptionStatus === "ACTIVE" && (
                            <button
                              type="button"
                              disabled={supportBusyId === row.id}
                              onClick={() => enterSupportView(row.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:border-orange-300 hover:bg-[#FFF7ED] hover:text-[#C2410C] disabled:opacity-50"
                            >
                              {supportBusyId === row.id ? (
                                <ButtonSpinner className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              Support View
                            </button>
                          )}

                          {row.subscriptionStatus === "ACTIVE" ? (
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() =>
                                updateRestaurant(row.id, {
                                  subscriptionStatus: "SUSPENDED",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() =>
                                updateRestaurant(row.id, {
                                  subscriptionStatus: "ACTIVE",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Audited Platform Activity Logs */}
        <section className="surface-card rounded-3xl p-6">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-zinc-700" />
              <h2 className="font-display text-base font-bold tracking-[-0.015em] text-zinc-900">
                Audited Support &amp; Platform Activity Logs
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-zinc-400">
              Latest {auditLogs.length} events
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              No audit logs recorded yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-zinc-100">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        log.action.startsWith("SUPPORT_VIEW")
                          ? "bg-amber-100 text-amber-800"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="font-semibold text-zinc-900">
                      {log.actorName}
                    </span>
                    {log.targetRestaurantName && (
                      <span className="text-zinc-500">
                        → {log.targetRestaurantName}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
