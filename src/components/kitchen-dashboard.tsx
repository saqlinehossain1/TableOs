"use client";

import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  GripVertical,
  PackageX,
  RefreshCw,
  Search,
  Store,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import { playAlertChime } from "@/lib/sound-alerts";
import type {
  BoardOrderDTO,
  KitchenBoardData,
  KitchenMenuStockItemDTO,
} from "@/lib/staff-board-data";

function elapsedMinutes(isoString: string | null, nowMs: number): number {
  if (!isoString) return 0;
  return Math.max(
    0,
    Math.floor((nowMs - new Date(isoString).getTime()) / 60_000),
  );
}

export function KitchenDashboard({
  restaurant,
  staff,
  initialBoard,
}: {
  restaurant: {
    name: string;
    slug: string;
    accentColor?: string;
    logoUrl?: string | null;
  };
  staff: {
    id: string;
    name: string;
    role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  };
  initialBoard: KitchenBoardData;
}) {
  const [board, setBoard] = useState<KitchenBoardData>(initialBoard);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockSearch, setStockSearch] = useState("");
  const [checkedLineIds, setCheckedLineIds] = useState<Record<string, boolean>>(
    {},
  );
  const [mobileLane, setMobileLane] = useState<
    "CONFIRMED" | "PREPARING" | "READY"
  >("CONFIRMED");
  const [draggingTicket, setDraggingTicket] = useState<{
    id: string;
    fromLane: "CONFIRMED" | "PREPARING" | "READY";
  } | null>(null);
  const [dragOverLane, setDragOverLane] = useState<
    "CONFIRMED" | "PREPARING" | "READY" | null
  >(null);

  const prevConfirmedCountRef = useRef(initialBoard.confirmedOrders.length);

  const fetchBoard = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch("/api/kitchen/board", { cache: "no-store" });
        if (!res.ok) return;
        const next: KitchenBoardData = await res.json();
        if (
          soundEnabled &&
          next.confirmedOrders.length > prevConfirmedCountRef.current
        ) {
          playAlertChime("kitchen");
        }
        prevConfirmedCountRef.current = next.confirmedOrders.length;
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
    }, 4_000);
    const clock = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [fetchBoard]);

  useEffect(() => {
    const activeTickets =
      board.confirmedOrders.length + board.preparingOrders.length;
    document.title =
      activeTickets > 0
        ? `(${activeTickets}) Kitchen KDS · ${restaurant.name} · TableOS`
        : `Kitchen KDS · ${restaurant.name} · TableOS`;
  }, [
    board.confirmedOrders.length,
    board.preparingOrders.length,
    restaurant.name,
  ]);

  async function updateOrderStatus(
    orderId: string,
    status: "PREPARING" | "READY" | "CANCELLED",
  ) {
    const key = `kds:${orderId}:${status}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const res = await fetch(`/api/staff/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not update ticket.");
        return;
      }
      await fetchBoard(false);
    } catch {
      setBannerError("Network error while updating kitchen ticket.");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleStock(item: KitchenMenuStockItemDTO) {
    const key = `stock:${item.id}`;
    setBusyKey(key);
    setBannerError(null);
    try {
      const res = await fetch(`/api/kitchen/menu-items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || "Could not toggle stock status.");
        return;
      }
      setBoard((prev) => ({
        ...prev,
        menuStockItems: prev.menuStockItems.map((m) =>
          m.id === item.id ? { ...m, isAvailable: !item.isAvailable } : m,
        ),
      }));
    } catch {
      setBannerError("Network error updating stock.");
    } finally {
      setBusyKey(null);
    }
  }

  const filteredStock = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return board.menuStockItems;
    return board.menuStockItems.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.categoryName.toLowerCase().includes(q),
    );
  }, [board.menuStockItems, stockSearch]);

  const outOfStockCount = board.menuStockItems.filter((m) => !m.isAvailable).length;
  const isManagerOrOwner = staff.role === "OWNER" || staff.role === "MANAGER";

  function canDropIntoLane(
    fromLane: "CONFIRMED" | "PREPARING" | "READY",
    targetLane: "CONFIRMED" | "PREPARING" | "READY",
  ): boolean {
    if (fromLane === "CONFIRMED" && targetLane === "PREPARING") return true;
    if (fromLane === "PREPARING" && targetLane === "READY") return true;
    return false;
  }

  function handleLaneDragOver(
    e: React.DragEvent<HTMLElement>,
    targetLane: "CONFIRMED" | "PREPARING" | "READY",
  ) {
    if (!draggingTicket) return;
    if (!canDropIntoLane(draggingTicket.fromLane, targetLane)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverLane !== targetLane) {
      setDragOverLane(targetLane);
    }
  }

  async function handleLaneDrop(
    e: React.DragEvent<HTMLElement>,
    targetLane: "CONFIRMED" | "PREPARING" | "READY",
  ) {
    e.preventDefault();
    const ticket = draggingTicket;
    setDraggingTicket(null);
    setDragOverLane(null);
    if (!ticket || !canDropIntoLane(ticket.fromLane, targetLane)) return;
    const nextStatus = targetLane === "PREPARING" ? "PREPARING" : "READY";
    await updateOrderStatus(ticket.id, nextStatus);
  }

  function renderTicketCard(order: BoardOrderDTO, lane: "CONFIRMED" | "PREPARING" | "READY") {
    const mins = elapsedMinutes(order.confirmedAt || order.createdAt, nowMs);
    const isUrgent = lane !== "READY" && mins >= 20;
    const isWarm = lane !== "READY" && mins >= 10 && mins < 20;
    const canAdvance = lane === "CONFIRMED" || lane === "PREPARING";
    const isDragging = draggingTicket?.id === order.id;

    return (
      <article
        key={order.id}
        draggable={canAdvance && busyKey === null}
        onDragStart={(e) => {
          if (!canAdvance) return;
          e.dataTransfer.setData("text/plain", order.id);
          e.dataTransfer.effectAllowed = "move";
          setDraggingTicket({ id: order.id, fromLane: lane });
        }}
        onDragEnd={() => {
          setDraggingTicket(null);
          setDragOverLane(null);
        }}
        className={`rounded-2xl border p-4 shadow-lg transition ${
          canAdvance ? "cursor-grab active:cursor-grabbing" : ""
        } ${isDragging ? "scale-[0.98] opacity-55 ring-2 ring-orange-400/60" : ""} ${
          lane === "READY"
            ? "border-emerald-500/45 bg-slate-900/95 shadow-[0_0_24px_-10px_rgba(16,185,129,0.35)]"
            : isUrgent
              ? "border-rose-500/65 bg-slate-900/95 shadow-[0_0_28px_-8px_rgba(244,63,94,0.45)]"
              : isWarm
                ? "border-amber-500/55 bg-slate-900/95 shadow-[0_0_24px_-10px_rgba(245,158,11,0.3)]"
                : "border-slate-800 bg-slate-900/95"
        }`}
      >
        <div
          onClick={() => {
            if (busyKey !== null) return;
            if (lane === "CONFIRMED") {
              void updateOrderStatus(order.id, "PREPARING");
            } else if (lane === "PREPARING") {
              void updateOrderStatus(order.id, "READY");
            }
          }}
          title={
            lane === "CONFIRMED"
              ? "Click or drag to Preparing"
              : lane === "PREPARING"
                ? "Click or drag to Ready"
                : undefined
          }
          className={`flex items-start justify-between gap-2 border-b border-slate-800 pb-3 ${
            canAdvance ? "cursor-pointer rounded-t-xl transition hover:bg-slate-800/40 -mx-1 px-1" : ""
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              {canAdvance && (
                <GripVertical className="h-4 w-4 shrink-0 text-slate-500" />
              )}
              <span className="font-mono text-lg font-extrabold tabular-nums text-white">
                #{order.orderNumber}
              </span>
              <span
                className={`rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                  order.tableType === "VIP"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-slate-800 text-slate-200"
                }`}
              >
                {order.tableLabel}
              </span>
            </div>
            {order.estimatedPrepMins && (
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                Target ~{order.estimatedPrepMins}m
              </p>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
              lane === "READY"
                ? "bg-emerald-500/20 text-emerald-300"
                : isUrgent
                  ? "animate-pulse bg-rose-500/20 text-rose-300"
                  : isWarm
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-slate-800 text-slate-300"
            }`}
          >
            <Clock className="h-3 w-3" />
            {mins}m
          </span>
        </div>

        <ul className="mt-3 space-y-2">
          {order.items.map((line) => {
            const checked = Boolean(checkedLineIds[line.id]);
            return (
              <li key={line.id}>
                <button
                  type="button"
                  onClick={() =>
                    setCheckedLineIds((prev) => ({
                      ...prev,
                      [line.id]: !prev[line.id],
                    }))
                  }
                  className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                    checked
                      ? "bg-slate-800/40 text-slate-500 line-through"
                      : "bg-slate-800/80 text-white hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 min-w-7 items-center justify-center rounded-lg font-mono text-sm font-extrabold ${
                      checked
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-orange-500/20 text-orange-300"
                    }`}
                  >
                    {line.quantity}×
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-snug">
                      {line.nameSnapshot}
                      {line.variantNameSnapshot && (
                        <span className="ml-1.5 text-xs font-semibold text-slate-400">
                          ({line.variantNameSnapshot})
                        </span>
                      )}
                    </p>
                    {line.specialInstructions && (
                      <p className="mt-0.5 text-xs font-semibold text-amber-300">
                        Note: {line.specialInstructions}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>

        {order.notes && (
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
            Table Note: {order.notes}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          {lane === "CONFIRMED" && (
            <>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void updateOrderStatus(order.id, "PREPARING")}
                className="btn-tactile-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:opacity-50"
              >
                {busyKey === `kds:${order.id}:PREPARING` ? (
                  <ButtonSpinner />
                ) : (
                  <Flame className="h-4 w-4" />
                )}
                Start Cooking
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void updateOrderStatus(order.id, "CANCELLED")}
                className="min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                title="Cancel ticket"
              >
                Cancel
              </button>
            </>
          )}

          {lane === "PREPARING" && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void updateOrderStatus(order.id, "READY")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {busyKey === `kds:${order.id}:READY` ? (
                <ButtonSpinner />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Mark Ready to Serve
            </button>
          )}

          {lane === "READY" && (
            <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2.5 text-xs font-bold text-emerald-300">
              <Check className="h-4 w-4" />
              Waiting for Waiter Pickup
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <div
      className="relative min-h-screen overflow-x-clip bg-[#1C211E] pb-16 text-[#F6F5F1]"
      style={
        restaurant.accentColor
          ? ({
              "--restaurant-accent": restaurant.accentColor,
              "--accent-primary": restaurant.accentColor,
            } as React.CSSProperties)
          : undefined
      }
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(47,93,70,0.22),transparent_70%)]"
      />

      {/* Dark Header */}
      <header className="sticky top-0 z-30 border-b border-[#2A312D] bg-[#1C211E]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {restaurant.logoUrl ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-white p-0.5 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.logoUrl}
                  alt={`${restaurant.name} logo`}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white shadow-md">
                <ChefHat className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-white">
                  Kitchen Display (KDS) — {restaurant.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.03em] text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Live 4s
                </span>
              </div>
              <p className="font-mono text-xs text-slate-400">
                {staff.name} · {staff.role}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStockModalOpen(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-orange-500"
            >
              <PackageX className="h-3.5 w-3.5 text-rose-400" />
              86 / Stock Out
              {outOfStockCount > 0 && (
                <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-rose-300">
                  {outOfStockCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                soundEnabled
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-900 text-slate-400"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {soundEnabled ? "Chime On" : "Muted"}
            </button>

            <button
              type="button"
              onClick={() => void fetchBoard(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {isManagerOrOwner && (
              <>
                <Link
                  href="/staff"
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                >
                  <Bell className="h-3.5 w-3.5 text-orange-400" />
                  Waiter
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                >
                  <Store className="h-3.5 w-3.5" />
                  Admin
                </Link>
              </>
            )}

            <LogoutButton
              redirectTo="/staff-login"
              className="border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {bannerError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-xs font-semibold text-rose-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {bannerError}
            </span>
            <button type="button" onClick={() => setBannerError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Mobile Lane Switcher */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5 lg:hidden">
          {(
            [
              {
                key: "CONFIRMED",
                label: `New (${board.confirmedOrders.length})`,
              },
              {
                key: "PREPARING",
                label: `Cooking (${board.preparingOrders.length})`,
              },
              {
                key: "READY",
                label: `Ready (${board.readyOrders.length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobileLane(tab.key)}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                mobileLane === tab.key
                  ? "bg-orange-600 text-white"
                  : "text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 3-Column KDS Kanban */}
        <BlurFade delayMs={40}>
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Lane 1: Confirmed / New */}
            <section
              className={`space-y-3 rounded-3xl border border-slate-800 bg-slate-900/50 p-4 ${
                mobileLane !== "CONFIRMED" ? "hidden lg:block" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  <h2 className="font-display text-base font-bold text-white">
                    Incoming Tickets
                  </h2>
                </div>
                <span className="rounded-full bg-orange-500/20 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-orange-300">
                  {board.confirmedOrders.length}
                </span>
              </div>

              {board.confirmedOrders.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  No incoming confirmed orders yet.
                </p>
              ) : (
                board.confirmedOrders.map((o) =>
                  renderTicketCard(o, "CONFIRMED"),
                )
              )}
            </section>

            {/* Lane 2: Preparing */}
            <section
              onDragOver={(e) => handleLaneDragOver(e, "PREPARING")}
              onDragLeave={() => {
                if (dragOverLane === "PREPARING") setDragOverLane(null);
              }}
              onDrop={(e) => void handleLaneDrop(e, "PREPARING")}
              className={`space-y-3 rounded-3xl border p-4 transition-all duration-200 ${
                mobileLane !== "PREPARING" ? "hidden lg:block" : ""
              } ${
                dragOverLane === "PREPARING"
                  ? "border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40"
                  : draggingTicket &&
                      canDropIntoLane(draggingTicket.fromLane, "PREPARING")
                    ? "border-dashed border-sky-400/60 bg-slate-900/70"
                    : "border-slate-800 bg-slate-900/50"
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  <h2 className="font-display text-base font-bold text-white">
                    Preparing
                  </h2>
                </div>
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-sky-300">
                  {board.preparingOrders.length}
                </span>
              </div>

              {draggingTicket &&
                canDropIntoLane(draggingTicket.fromLane, "PREPARING") && (
                  <div className="rounded-xl border border-dashed border-sky-400/70 bg-sky-500/10 py-2 text-center text-xs font-semibold text-sky-200">
                    Drop here to Start Cooking
                  </div>
                )}

              {board.preparingOrders.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  Nothing cooking right now.
                </p>
              ) : (
                board.preparingOrders.map((o) =>
                  renderTicketCard(o, "PREPARING"),
                )
              )}
            </section>

            {/* Lane 3: Ready */}
            <section
              onDragOver={(e) => handleLaneDragOver(e, "READY")}
              onDragLeave={() => {
                if (dragOverLane === "READY") setDragOverLane(null);
              }}
              onDrop={(e) => void handleLaneDrop(e, "READY")}
              className={`space-y-3 rounded-3xl border p-4 transition-all duration-200 ${
                mobileLane !== "READY" ? "hidden lg:block" : ""
              } ${
                dragOverLane === "READY"
                  ? "border-emerald-400 bg-emerald-500/15 ring-2 ring-emerald-400/40"
                  : draggingTicket &&
                      canDropIntoLane(draggingTicket.fromLane, "READY")
                    ? "border-dashed border-emerald-400/60 bg-slate-900/70"
                    : "border-slate-800 bg-slate-900/50"
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <h2 className="font-display text-base font-bold text-white">
                    Ready for Pickup
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-emerald-300">
                  {board.readyOrders.length}
                </span>
              </div>

              {draggingTicket &&
                canDropIntoLane(draggingTicket.fromLane, "READY") && (
                  <div className="rounded-xl border border-dashed border-emerald-400/70 bg-emerald-500/10 py-2 text-center text-xs font-semibold text-emerald-200">
                    Drop here to Mark Ready
                  </div>
                )}

              {board.readyOrders.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  Ready dishes waiting for waiter pickup appear here.
                </p>
              ) : (
                board.readyOrders.map((o) => renderTicketCard(o, "READY"))
              )}
            </section>
          </div>
        </BlurFade>

        {/* Recently Served Strip */}
        {board.recentlyServedOrders.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Recently Served
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {board.recentlyServedOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300"
                >
                  <span className="font-mono font-bold text-white">
                    #{o.orderNumber}
                  </span>{" "}
                  · {o.tableLabel} ({o.items.reduce((s, i) => s + i.quantity, 0)}{" "}
                  items)
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* One-Tap 86 / Out of Stock Modal */}
      {stockModalOpen && (
        <div
          onClick={() => setStockModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 animate-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  One-Tap 86 / Stock Toggle
                </h2>
                <p className="text-xs text-slate-400">
                  Instantly mark dishes unavailable on guest QR menus
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockModalOpen(false)}
                className="rounded-full bg-slate-800 p-2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-slate-800 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="search"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Search dish or category..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="max-h-[55vh] divide-y divide-slate-800 overflow-y-auto px-5 py-2">
              {filteredStock.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        item.isAvailable
                          ? "text-white"
                          : "text-slate-500 line-through"
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.categoryName}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `stock:${item.id}`}
                    onClick={() => void toggleStock(item)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      item.isAvailable
                        ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                        : "border border-rose-500/40 bg-rose-500/20 text-rose-300 hover:bg-emerald-500/20 hover:text-emerald-300"
                    }`}
                  >
                    {item.isAvailable ? "In Stock" : "Out of Stock"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
