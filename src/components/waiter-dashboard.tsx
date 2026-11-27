"use client";

import {
  AlertTriangle,
  Banknote,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Crown,
  Droplets,
  HelpCircle,
  LayoutGrid,
  Map as MapIcon,
  Power,
  Receipt,
  RefreshCw,
  Store,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import {
  BorderBeamCard,
  MagicCard,
  NumberTicker,
} from "@/components/ui/magic-ui";
import { playAlertChime } from "@/lib/sound-alerts";
import type {
  BoardOrderDTO,
  BoardTableDTO,
  WaiterBoardData,
} from "@/lib/staff-board-data";

const CALL_LABELS: Record<
  string,
  { label: string; bg: string; text: string; icon: typeof Bell }
> = {
  WATER: {
    label: "Water / Tissue",
    bg: "bg-sky-50 border-sky-200",
    text: "text-sky-700",
    icon: Droplets,
  },
  BILL: {
    label: "Bring Bill",
    bg: "bg-emerald-50 border-emerald-200",
    text: "text-emerald-700",
    icon: Receipt,
  },
  HELP: {
    label: "Need Help",
    bg: "bg-amber-50 border-amber-200",
    text: "text-amber-700",
    icon: HelpCircle,
  },
  GENERAL: {
    label: "Waiter Requested",
    bg: "bg-rose-50 border-rose-200",
    text: "text-rose-700",
    icon: BellRing,
  },
};

function formatElapsed(isoString: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(isoString).getTime()) / 1000),
  );
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function WaiterDashboard({
  restaurant,
  staff,
  initialBoard,
}: {
  restaurant: {
    name: string;
    slug: string;
    accentColor: string;
    logoUrl?: string | null;
  };
  staff: {
    id: string;
    name: string;
    role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  };
  initialBoard: WaiterBoardData;
}) {
  const [board, setBoard] = useState<WaiterBoardData>(initialBoard);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [tableViewMode, setTableViewMode] = useState<"grid" | "map">("grid");
  const [prepByOrderId, setPrepByOrderId] = useState<Record<string, number>>(
    {},
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [confirmCloseSessionId, setConfirmCloseSessionId] = useState<
    string | null
  >(null);

  const prevCountsRef = useRef({
    pending: initialBoard.pendingOrders.length,
    calls: initialBoard.waiterCalls.length,
    ready: initialBoard.readyOrders.length,
    payments: initialBoard.pendingPayments.length,
  });

  const selectedTable: BoardTableDTO | null = useMemo(
    () => board.tables.find((t) => t.id === selectedTableId) || null,
    [board.tables, selectedTableId],
  );

  const fetchBoard = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch("/api/staff/board", { cache: "no-store" });
        if (!res.ok) return;
        const next: WaiterBoardData = await res.json();

        const prev = prevCountsRef.current;
        if (
          soundEnabled &&
          (next.pendingOrders.length > prev.pending ||
            next.waiterCalls.length > prev.calls ||
            next.readyOrders.length > prev.ready ||
            next.pendingPayments.length > prev.payments)
        ) {
          playAlertChime("waiter");
        }
        prevCountsRef.current = {
          pending: next.pendingOrders.length,
          calls: next.waiterCalls.length,
          ready: next.readyOrders.length,
          payments: next.pendingPayments.length,
        };
        setBoard(next);
        setNowMs(Date.now());
      } catch {
        // Silent polling failure.
      } finally {
        if (manual) setRefreshing(false);
      }
    },
    [soundEnabled],
  );

  useEffect(() => {
    const poll = setInterval(() => {
      void fetchBoard(false);
    }, 5_000);
    const clock = setInterval(() => setNowMs(Date.now()), 20_000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [fetchBoard]);

  useEffect(() => {
    const attentionCount =
      board.pendingOrders.length +
      board.waiterCalls.length +
      board.readyOrders.length;
    document.title =
      attentionCount > 0
        ? `(${attentionCount}) Waiter · ${restaurant.name} · TableOS`
        : `Waiter Portal · ${restaurant.name} · TableOS`;
  }, [
    board.pendingOrders.length,
    board.waiterCalls.length,
    board.readyOrders.length,
    restaurant.name,
  ]);

  async function handleOrderAction(
    order: BoardOrderDTO,
    status: "CONFIRMED" | "SERVED" | "CANCELLED",
  ) {
    const key = `order:${order.id}:${status}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const estimatedPrepMins =
        status === "CONFIRMED" ? (prepByOrderId[order.id] ?? 15) : undefined;
      const res = await fetch(`/api/staff/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, estimatedPrepMins }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not update order.");
        return;
      }
      await fetchBoard(false);
    } catch {
      setBannerError("Network error while updating order.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCallAction(
    callId: string,
    status: "ACKNOWLEDGED" | "RESOLVED",
  ) {
    const key = `call:${callId}:${status}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const res = await fetch(`/api/staff/waiter-calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not update waiter call.");
        return;
      }
      await fetchBoard(false);
    } catch {
      setBannerError("Network error while resolving call.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCloseSession(sessionId: string) {
    const key = `session:${sessionId}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const res = await fetch(`/api/staff/sessions/${sessionId}/close`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not close table session.");
        return;
      }
      setConfirmCloseSessionId(null);
      setSelectedTableId(null);
      await fetchBoard(false);
    } catch {
      setBannerError("Network error while closing table session.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handlePaymentAction(
    paymentId: string,
    status: "PAID" | "CANCELLED",
    closeSession = false,
  ) {
    const key = `payment:${paymentId}:${status}:${closeSession ? "close" : "keep"}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const res = await fetch(`/api/staff/payments/${paymentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, closeSession }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not update payment status.");
        return;
      }
      await fetchBoard(false);
    } catch {
      setBannerError("Network error while updating payment.");
    } finally {
      setBusyKey(null);
    }
  }

  const occupiedCount = board.tables.filter((t) => t.activeSession !== null).length;
  const isManagerOrOwner = staff.role === "OWNER" || staff.role === "MANAGER";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#FAF8F5] pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(234,88,12,0.08),transparent_70%)]"
      />

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {restaurant.logoUrl ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white p-0.5 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.logoUrl}
                  alt={`${restaurant.name} logo`}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                style={{ backgroundColor: restaurant.accentColor }}
              >
                <Bell className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-zinc-900">
                  Waiter Portal — {restaurant.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.03em] text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live 5s
                </span>
              </div>
              <p className="font-mono text-xs text-zinc-500">
                {staff.name} · {staff.role}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40 ${
                soundEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50"
              }`}
              title="Toggle alert chime"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {soundEnabled ? "Sound On" : "Muted"}
            </button>

            <button
              type="button"
              onClick={() => void fetchBoard(true)}
              className="btn-tactile-outline inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {isManagerOrOwner && (
              <>
                <Link
                  href="/kitchen"
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <ChefHat className="h-3.5 w-3.5 text-orange-400" />
                  KDS
                </Link>
                <Link
                  href="/admin"
                  className="btn-tactile-outline inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <Store className="h-3.5 w-3.5" />
                  Admin
                </Link>
              </>
            )}

            <LogoutButton redirectTo="/staff-login" />
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {bannerError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {bannerError}
            </span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="cursor-pointer rounded-lg p-1 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <BlurFade delayMs={0}>
            {board.pendingOrders.length > 0 ? (
              <BorderBeamCard className="h-full rounded-2xl bg-amber-50/40 p-4">
                <p className="text-xs font-medium text-amber-800">
                  Pending Confirmation
                </p>
                <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker value={board.pendingOrders.length} />
                </p>
              </BorderBeamCard>
            ) : (
              <MagicCard className="h-full rounded-2xl p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Pending Confirmation
                </p>
                <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker value={0} />
                </p>
              </MagicCard>
            )}
          </BlurFade>

          <BlurFade delayMs={50}>
            <MagicCard
              className={`h-full rounded-2xl p-4 ${
                board.waiterCalls.length > 0
                  ? "border-rose-300 bg-rose-50/40"
                  : ""
              }`}
            >
              <p className="text-xs font-medium text-zinc-500">
                Waiter Calls
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-rose-600">
                <NumberTicker value={board.waiterCalls.length} />
              </p>
            </MagicCard>
          </BlurFade>

          <BlurFade delayMs={100}>
            <MagicCard
              className={`h-full rounded-2xl p-4 ${
                board.readyOrders.length > 0
                  ? "border-emerald-300 bg-emerald-50/40"
                  : ""
              }`}
            >
              <p className="text-xs font-medium text-zinc-500">
                Ready to Serve
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-emerald-700">
                <NumberTicker value={board.readyOrders.length} />
              </p>
            </MagicCard>
          </BlurFade>

          <BlurFade delayMs={150}>
            <MagicCard className="h-full rounded-2xl p-4">
              <p className="text-xs font-medium text-zinc-500">
                Active Tables
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                <NumberTicker value={occupiedCount} />{" "}
                <span className="text-base font-normal text-zinc-400">
                  / {board.tables.length}
                </span>
              </p>
            </MagicCard>
          </BlurFade>
        </section>

        {/* Main Split Layout */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Priority Alerts + Pending Orders + Ready Queue */}
          <div className="space-y-6 lg:col-span-7">
            {/* 0. Pending Bill & Payment Requests */}
            {board.pendingPayments.length > 0 && (
              <section className="surface-card rounded-2xl border-emerald-300 bg-emerald-50/40 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-emerald-200/70 pb-3">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-emerald-700" />
                    <h2 className="font-display text-base font-bold text-zinc-900">
                      Bill &amp; Payment Requests
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {board.pendingPayments.length} due
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {board.pendingPayments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-3.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            {payment.tableLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            <CreditCard className="h-3 w-3" />
                            {payment.method.replace("_", " ")}
                          </span>
                          <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-700">
                            ৳{payment.amount.toFixed(0)}
                          </span>
                        </div>
                        {payment.gatewayRef && (
                          <p className="mt-1 font-mono text-xs text-zinc-600">
                            Ref / TxnID: {payment.gatewayRef}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            void handlePaymentAction(payment.id, "PAID", false)
                          }
                          className="min-h-11 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            void handlePaymentAction(payment.id, "PAID", true)
                          }
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {busyKey ===
                            `payment:${payment.id}:PAID:close` && (
                            <ButtonSpinner />
                          )}
                          Paid &amp; Reset Table
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 1. Waiter Calls Queue */}
            <section className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-rose-600" />
                  <h2 className="font-display text-base font-bold text-zinc-900">
                    Live Waiter Calls
                  </h2>
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-700">
                  {board.waiterCalls.length} open
                </span>
              </div>

              {board.waiterCalls.length === 0 ? (
                <p className="py-5 text-center text-xs text-zinc-500">
                  No active waiter calls right now.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {board.waiterCalls.map((call) => {
                    const meta =
                      CALL_LABELS[call.callType] || CALL_LABELS.GENERAL;
                    const Icon = meta.icon;
                    return (
                      <div
                        key={call.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${meta.bg}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs ${meta.text}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-zinc-900">
                                {call.tableLabel}
                              </span>
                              <span
                                className={`rounded-full bg-white px-2 py-0.5 text-[11px] font-bold ${meta.text}`}
                              >
                                {meta.label}
                              </span>
                              <span className="font-mono text-[11px] text-zinc-500">
                                {formatElapsed(call.createdAt, nowMs)}
                              </span>
                            </div>
                            {call.note && (
                              <p className="mt-0.5 text-xs text-zinc-700">
                                &ldquo;{call.note}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {call.status === "OPEN" && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                void handleCallAction(call.id, "ACKNOWLEDGED")
                              }
                              className="min-h-11 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-bold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
                            >
                              On My Way
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void handleCallAction(call.id, "RESOLVED")
                            }
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {busyKey === `call:${call.id}:RESOLVED` ? (
                              <ButtonSpinner />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                            Resolve
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 2. Pending Confirmation Orders */}
            <section className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-base font-bold text-zinc-900">
                    Pending Orders — Verify at Table
                  </h2>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-700">
                  {board.pendingOrders.length} waiting
                </span>
              </div>

              {board.pendingOrders.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  All guest orders are confirmed. New table orders will appear
                  here automatically.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {board.pendingOrders.map((order) => {
                    const selectedPrep = prepByOrderId[order.id] ?? 15;
                    const confirming =
                      busyKey === `order:${order.id}:CONFIRMED`;
                    const cancelling =
                      busyKey === `order:${order.id}:CANCELLED`;
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-amber-200 bg-[#FAF8F5] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-xl bg-zinc-900 px-3 py-1 text-xs font-extrabold text-white">
                              {order.tableLabel}
                            </span>
                            {order.tableType === "VIP" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                <Crown className="h-3 w-3" />
                                VIP
                              </span>
                            )}
                            <span className="font-mono text-sm font-extrabold text-zinc-900">
                              Order #{order.orderNumber}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs text-zinc-500">
                              {formatElapsed(order.createdAt, nowMs)}
                            </span>
                            <span className="font-mono text-sm font-extrabold tabular-nums text-[#C2410C]">
                              ৳{order.totalAmount.toFixed(0)}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-3 space-y-1.5 rounded-xl border border-zinc-200 bg-white p-3">
                          {order.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-extrabold text-zinc-900">
                                  {item.quantity}× {item.nameSnapshot}
                                </span>
                                {item.variantNameSnapshot && (
                                  <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                                    {item.variantNameSnapshot}
                                  </span>
                                )}
                                {item.specialInstructions && (
                                  <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                                    Note: &ldquo;{item.specialInstructions}&rdquo;
                                  </p>
                                )}
                              </div>
                              <span className="font-mono font-semibold tabular-nums text-zinc-600">
                                ৳
                                {(item.unitPriceSnapshot * item.quantity).toFixed(
                                  0,
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {order.notes && (
                          <p className="mt-2 rounded-lg bg-amber-100/70 px-3 py-1.5 text-xs font-semibold text-amber-900">
                            Guest Note: {order.notes}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="mr-1 text-xs font-semibold text-zinc-600">
                              Est. Prep:
                            </span>
                            {[10, 15, 20, 30].map((mins) => (
                              <button
                                key={mins}
                                type="button"
                                onClick={() =>
                                  setPrepByOrderId((prev) => ({
                                    ...prev,
                                    [order.id]: mins,
                                  }))
                                }
                                className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                                  selectedPrep === mins
                                    ? "bg-zinc-900 text-white"
                                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-orange-300"
                                }`}
                              >
                                {mins}m
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                void handleOrderAction(order, "CANCELLED")
                              }
                              className="min-h-11 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              {cancelling ? "Cancelling..." : "Decline"}
                            </button>
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                void handleOrderAction(order, "CONFIRMED")
                              }
                              className="btn-tactile-primary inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
                            >
                              {confirming ? (
                                <ButtonSpinner />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )}
                              Confirm & Send ({selectedPrep}m)
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3. Ready To Serve Queue */}
            <section className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-emerald-600" />
                  <h2 className="font-display text-base font-bold text-zinc-900">
                    Ready for Table Delivery
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-700">
                  {board.readyOrders.length} ready
                </span>
              </div>

              {board.readyOrders.length === 0 ? (
                <p className="py-5 text-center text-xs text-zinc-500">
                  Orders marked Ready in Kitchen Display will appear here for
                  pickup.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {board.readyOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-emerald-700 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            {order.tableLabel}
                          </span>
                          <span className="font-mono text-sm font-extrabold text-zinc-900">
                            Order #{order.orderNumber}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {order.items.reduce((s, i) => s + i.quantity, 0)}{" "}
                            items
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-600">
                          {order.items
                            .map((i) => `${i.quantity}× ${i.nameSnapshot}`)
                            .join(", ")}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => void handleOrderAction(order, "SERVED")}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {busyKey === `order:${order.id}:SERVED` ? (
                          <ButtonSpinner />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                        Mark Served
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live Table Status & Session Reset */}
          <div className="lg:col-span-5">
            <section className="surface-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-900">
                    Live Floor Status
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Tap any table to inspect orders, bill &amp; reset session
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-1">
                  <button
                    type="button"
                    onClick={() => setTableViewMode("grid")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      tableViewMode === "grid"
                        ? "bg-white text-zinc-900 shadow-xs"
                        : "text-zinc-500"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableViewMode("map")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      tableViewMode === "map"
                        ? "bg-white text-zinc-900 shadow-xs"
                        : "text-zinc-500"
                    }`}
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    2D Map
                  </button>
                </div>
              </div>

              {tableViewMode === "grid" ? (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {board.tables.map((table) => {
                    const hasAlert =
                      table.openCallCount > 0 || table.pendingCount > 0;
                    const isVerified =
                      table.activeSession?.status === "CONFIRMED_ACTIVE";
                    const isOpenUnverified =
                      table.activeSession?.status === "OPEN_UNVERIFIED";

                    return (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => {
                          setSelectedTableId(table.id);
                          setConfirmCloseSessionId(null);
                        }}
                        className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.985] ${
                          hasAlert
                            ? "border-rose-300 bg-rose-50/70 hover:border-rose-400"
                            : isVerified
                              ? "border-emerald-300 bg-emerald-50/50 hover:border-emerald-400"
                              : isOpenUnverified
                                ? "border-amber-300 bg-amber-50/50 hover:border-amber-400"
                                : "border-zinc-200 bg-[#FAF8F5] hover:border-zinc-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-extrabold text-zinc-900">
                            {table.tableLabel}
                          </span>
                          {table.tableType === "VIP" && (
                            <Crown className="h-4 w-4 shrink-0 text-amber-500" />
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1">
                          {table.openCallCount > 0 && (
                            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              {table.openCallCount} Call
                            </span>
                          )}
                          {table.pendingCount > 0 && (
                            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              {table.pendingCount} Pending
                            </span>
                          )}
                          {table.readyCount > 0 && (
                            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              {table.readyCount} Ready
                            </span>
                          )}
                          {!table.activeSession && (
                            <span className="text-[11px] font-medium text-zinc-400">
                              Idle · {table.capacity} seats
                            </span>
                          )}
                          {table.activeSession &&
                            table.openCallCount === 0 &&
                            table.pendingCount === 0 &&
                            table.readyCount === 0 && (
                              <span className="text-[11px] font-semibold text-zinc-600">
                                {isVerified ? "Dining Active" : "Browsing Menu"}
                              </span>
                            )}
                        </div>

                        {table.totalBillAmount > 0 && (
                          <p className="mt-2 font-mono text-xs font-extrabold tabular-nums text-zinc-900">
                            Bill: ৳{table.totalBillAmount.toFixed(0)}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="relative mt-4 h-[340px] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-[radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:18px_18px] bg-[#FAF8F5]">
                  {board.tables.map((table) => {
                    const hasAlert =
                      table.openCallCount > 0 || table.pendingCount > 0;
                    const isVerified =
                      table.activeSession?.status === "CONFIRMED_ACTIVE";
                    return (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => {
                          setSelectedTableId(table.id);
                          setConfirmCloseSessionId(null);
                        }}
                        style={{ left: `${table.posX}%`, top: `${table.posY}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 border px-2.5 py-2 text-center shadow-sm transition hover:scale-105 ${
                          table.shape === "ROUND"
                            ? "rounded-full"
                            : "rounded-xl"
                        } ${
                          hasAlert
                            ? "border-rose-500 bg-rose-100 text-rose-900 animate-pulse"
                            : isVerified
                              ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                              : table.activeSession
                                ? "border-amber-400 bg-amber-100 text-amber-900"
                                : "border-zinc-300 bg-white text-zinc-700"
                        }`}
                      >
                        <p className="text-[11px] font-extrabold leading-tight">
                          {table.tableLabel}
                        </p>
                        <p className="font-mono text-[10px]">
                          {table.totalBillAmount > 0
                            ? `৳${table.totalBillAmount.toFixed(0)}`
                            : `${table.capacity}p`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Table Session Drawer Modal */}
      {selectedTable && (
        <div
          onClick={() => setSelectedTableId(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 animate-modal-backdrop sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl animate-modal-pop sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-zinc-900">
                    {selectedTable.tableLabel}
                  </h2>
                  {selectedTable.tableType === "VIP" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      <Crown className="h-3.5 w-3.5" />
                      VIP
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                  <Users className="h-3.5 w-3.5" />
                  {selectedTable.capacity} seats ·{" "}
                  {selectedTable.activeSession
                    ? `Session: ${selectedTable.activeSession.status}`
                    : "No active dining session"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTableId(null)}
                className="rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!selectedTable.activeSession ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-zinc-700">
                  Table is currently idle
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  A dining session begins automatically when a guest scans this
                  table&apos;s QR code.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-[#FAF8F5] px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-zinc-500">
                      Running Table Total (incl. VAT)
                    </p>
                    <p className="font-mono text-xl font-extrabold tabular-nums text-zinc-900">
                      ৳{selectedTable.totalBillAmount.toFixed(0)}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-zinc-500">
                    Started{" "}
                    {formatElapsed(selectedTable.activeSession.startedAt, nowMs)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Session Orders ({selectedTable.orders.length})
                  </h3>
                  {selectedTable.orders.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-zinc-200 py-4 text-center text-xs text-zinc-500">
                      Guest opened the menu — no orders placed yet.
                    </p>
                  ) : (
                    selectedTable.orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl border border-zinc-200 bg-white p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-extrabold text-zinc-900">
                            Order #{o.orderNumber}
                          </span>
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-700">
                            {o.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-600">
                          {o.items
                            .map((i) => `${i.quantity}× ${i.nameSnapshot}`)
                            .join(", ")}
                        </p>
                        <div className="mt-2 flex items-center justify-between border-t border-zinc-100 pt-2">
                          <span className="font-mono text-xs font-bold text-zinc-900">
                            ৳{o.totalAmount.toFixed(0)}
                          </span>
                          {o.status === "READY" && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => void handleOrderAction(o, "SERVED")}
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                            >
                              Mark Served
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Close & Reset Table Session */}
                <div className="border-t border-zinc-100 pt-4">
                  {confirmCloseSessionId === selectedTable.activeSession.id ? (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                      <p className="text-xs font-bold text-rose-800">
                        Close &amp; Reset {selectedTable.tableLabel}?
                      </p>
                      <p className="mt-1 text-xs text-rose-700">
                        Guests currently on this session will be disconnected
                        and the next QR scan will start a fresh table session.
                      </p>
                      {(selectedTable.readyCount > 0 ||
                        selectedTable.preparingCount > 0 ||
                        selectedTable.pendingCount > 0) && (
                        <p className="mt-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-rose-800">
                          {selectedTable.readyCount > 0
                            ? `${selectedTable.readyCount} Ready order(s) will auto-mark as Served. `
                            : ""}
                          {selectedTable.preparingCount +
                            selectedTable.pendingCount >
                          0
                            ? `${
                                selectedTable.preparingCount +
                                selectedTable.pendingCount
                              } unserved/pending ticket(s) will be closed cleanly from Kitchen & Waiter queues.`
                            : ""}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            void handleCloseSession(
                              selectedTable.activeSession!.id,
                            )
                          }
                          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          {busyKey ===
                            `session:${selectedTable.activeSession.id}` && (
                            <ButtonSpinner />
                          )}
                          Confirm Close &amp; Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCloseSessionId(null)}
                          className="min-h-11 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmCloseSessionId(
                          selectedTable.activeSession!.id,
                        )
                      }
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                    >
                      <Power className="h-4 w-4" />
                      Close &amp; Reset Table Session
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
