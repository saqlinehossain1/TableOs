"use client";

import { BellRing, CookingPot, Inbox } from "lucide-react";
import { useRef, useState } from "react";
import { KitchenStockSheet } from "@/components/kitchen-stock";
import { KitchenTicket, type Lane } from "@/components/kitchen-ticket";
import { Notice, Sheet } from "@/components/ui/app-kit";
import {
  StaffFooter,
  StaffLinkNotice,
  StaffTitle,
  useStaffBoard,
  useTabTitle,
} from "@/components/ui/staff-board";
import { StaffHeader, useStaffPrefs } from "@/components/ui/staff-header";
import { BusyButton } from "@/components/ui/staff-parts";
import { KITCHEN_COPY } from "@/lib/kitchen-copy";
import type { BoardOrderDTO, KitchenBoardData } from "@/lib/staff-board-data";
import { STAFF_COPY } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

const LANES = [
  { id: "CONFIRMED", icon: Inbox },
  { id: "PREPARING", icon: CookingPot },
  { id: "READY", icon: BellRing },
] as const;

/** The only two moves the kitchen can make. */
const NEXT = { CONFIRMED: "PREPARING", PREPARING: "READY" } as const;

const newOrderIds = (board: KitchenBoardData) =>
  board.confirmedOrders.map((order) => order.id);

/** Open tickets that disappeared without being cooked and served. */
function vanishedOrders(previous: KitchenBoardData, next: KitchenBoardData) {
  const still = new Set(
    [
      ...next.confirmedOrders,
      ...next.preparingOrders,
      ...next.readyOrders,
      ...next.recentlyServedOrders,
    ].map((order) => order.id),
  );
  return [...previous.confirmedOrders, ...previous.preparingOrders].filter(
    (order) => !still.has(order.id),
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
    accentColor: string;
    logoUrl?: string | null;
  };
  staff: {
    id: string;
    name: string;
    role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  };
  initialBoard: KitchenBoardData;
}) {
  const prefs = useStaffPrefs("kitchen");
  const t = KITCHEN_COPY[prefs.lang];
  const common = STAFF_COPY[prefs.lang];

  const [lane, setLane] = useState<Lane>("CONFIRMED");
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [gone, setGone] = useState<BoardOrderDTO[]>([]);
  const [dragging, setDragging] = useState<BoardOrderDTO | null>(null);
  const [sheet, setSheet] = useState<
    { kind: "stock" } | { kind: "cancel"; orderId: string } | null
  >(null);
  /** Orders cancelled on this screen, which need no warning. */
  const cancelledHere = useRef(new Set<string>());

  const {
    board,
    nowMs,
    link,
    refresh,
    message,
    clearMessage,
    run,
    isBusy,
    titleRef,
  } = useStaffBoard(initialBoard, {
    url: "/api/kitchen/board",
    everyMs: 4_000,
    chime: "kitchen",
    sound: prefs.sound,
    common,
    alertIds: newOrderIds,
    onUpdate(previous, next) {
      const lost = vanishedOrders(previous, next).filter(
        (order) => !cancelledHere.current.has(order.id),
      );
      if (lost.length > 0) setGone((all) => [...all, ...lost]);
    },
  });

  const orders: Record<Lane, BoardOrderDTO[]> = {
    CONFIRMED: board.confirmedOrders,
    PREPARING: board.preparingOrders,
    READY: board.readyOrders,
  };
  const toCook = orders.CONFIRMED.length + orders.PREPARING.length;
  const soldOut = board.menuStockItems.filter((item) => !item.isAvailable);
  useTabTitle(toCook, `Kitchen, ${restaurant.name}`, nowMs);

  const setStatus = (order: BoardOrderDTO, status: string, done: string) =>
    run(
      order.id,
      status,
      `/api/staff/orders/${order.id}`,
      { method: "PATCH", body: { status } },
      done,
    );

  function advance(order: BoardOrderDTO) {
    if (order.status === "CONFIRMED") {
      void setStatus(order, "PREPARING", t.started(order.orderNumber));
    } else if (order.status === "PREPARING") {
      void setStatus(order, "READY", t.readyDone(order.orderNumber));
    }
  }

  async function cancel(order: BoardOrderDTO) {
    cancelledHere.current.add(order.id);
    const ok = await setStatus(
      order,
      "CANCELLED",
      t.cancelled(order.orderNumber),
    );
    if (ok) setSheet(null);
    else cancelledHere.current.delete(order.id);
  }

  function openSheet(next: NonNullable<typeof sheet>) {
    clearMessage();
    setSheet(next);
  }

  const cancelling =
    sheet?.kind === "cancel"
      ? board.confirmedOrders.find((order) => order.id === sheet.orderId)
      : undefined;
  const dropLane =
    dragging && NEXT[dragging.status as keyof typeof NEXT];

  return (
    <div className="app-screen pb-28 lg:pb-12" lang={prefs.lang}>
      <StaffHeader
        screen="kitchen"
        restaurant={restaurant}
        staff={staff}
        prefs={prefs}
      />

      <main className="mx-auto mt-4 max-w-7xl px-4 lg:px-6">
        <StaffLinkNotice
          link={link}
          common={common}
          onRetry={() => void refresh()}
        />
        {gone.length > 0 && (
          <Notice tone="danger" className="mb-5">
            <p>
              {t.gone(
                gone
                  .map((order) => `#${order.orderNumber} (${order.tableLabel})`)
                  .join(", "),
              )}
            </p>
            <button
              type="button"
              onClick={() => setGone([])}
              className="min-h-11 font-semibold underline underline-offset-4"
            >
              {t.gotIt}
            </button>
          </Notice>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <StaffTitle titleRef={titleRef}>{t.title(toCook)}</StaffTitle>
          <button
            type="button"
            onClick={() => openSheet({ kind: "stock" })}
            className="ui-button"
          >
            {t.stock} ({soldOut.length})
          </button>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
          {LANES.map(({ id }) => (
            <section
              key={id}
              onDragOver={(event) => {
                if (dropLane === id) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging && dropLane === id) advance(dragging);
                setDragging(null);
              }}
              className={cn(
                "min-w-0 rounded-2xl outline-2 outline-offset-8 lg:min-h-60",
                lane !== id && "max-lg:hidden",
                dropLane === id
                  ? "outline-dashed outline-(--accent-text)"
                  : "outline-transparent",
              )}
            >
              <h2 className="font-semibold text-(--accent-text)">
                {t.lanes[id]} ({orders[id].length})
              </h2>
              {orders[id].length === 0 ? (
                <p className="mt-2 text-(--text-muted)">{t.empty[id]}</p>
              ) : (
                <ul className="mt-2 grid items-start gap-3 sm:max-lg:grid-cols-2">
                  {orders[id].map((order) => (
                    <KitchenTicket
                      key={order.id}
                      order={order}
                      lane={id}
                      nowMs={nowMs}
                      t={t}
                      common={common}
                      done={ticked}
                      onToggleDish={(lineId) =>
                        setTicked((all) => ({ ...all, [lineId]: !all[lineId] }))
                      }
                      busy={isBusy(order.id)}
                      onAdvance={() => advance(order)}
                      onAskCancel={() =>
                        openSheet({ kind: "cancel", orderId: order.id })
                      }
                      onDrag={(on) => setDragging(on ? order : null)}
                    />
                  ))}
                </ul>
              )}

              {id === "READY" && board.recentlyServedOrders.length > 0 && (
                <details className="mt-4">
                  <summary className="min-h-11 cursor-pointer content-center font-semibold">
                    {t.served(board.recentlyServedOrders.length)}
                  </summary>
                  <ul className="space-y-1 pt-1">
                    {board.recentlyServedOrders.map((order) => (
                      <li key={order.id} className="flex justify-between gap-4">
                        <span className="min-w-0">{order.tableLabel}</span>
                        <span className="shrink-0 tabular-nums text-(--text-muted)">
                          #{order.orderNumber}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          ))}
        </div>
      </main>

      <StaffFooter
        message={sheet ? null : message}
        onDismiss={clearMessage}
        common={common}
        label={t.views}
        active={lane}
        onTab={setLane}
        tabs={LANES.map(({ id, icon }) => ({
          id,
          icon,
          label: t.lanes[id],
          count: orders[id].length,
        }))}
      />

      {sheet?.kind === "stock" && (
        <KitchenStockSheet
          items={board.menuStockItems}
          t={t}
          common={common}
          status={
            message && (
              <Notice tone={message.ok ? "ok" : "danger"}>{message.text}</Notice>
            )
          }
          isBusy={isBusy}
          onToggle={(item) =>
            void run(
              item.id,
              "stock",
              `/api/kitchen/menu-items/${item.id}`,
              { method: "PATCH", body: { isAvailable: !item.isAvailable } },
              item.isAvailable ? t.outDone(item.name) : t.backDone(item.name),
            )
          }
          onClose={() => {
            clearMessage();
            setSheet(null);
          }}
        />
      )}

      {cancelling && (
        <Sheet
          title={t.cancelTitle(cancelling.orderNumber)}
          closeLabel={common.close}
          onClose={() => setSheet(null)}
          footer={
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSheet(null)}
                className="ui-button flex-1"
              >
                {common.cancel}
              </button>
              <BusyButton
                busy={isBusy(cancelling.id)}
                onClick={() => void cancel(cancelling)}
                className="is-danger flex-1"
              >
                {t.cancelYes}
              </BusyButton>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="font-semibold">{cancelling.tableLabel}</p>
            <p>{t.cancelText}</p>
            {message && !message.ok && (
              <Notice tone="danger">{message.text}</Notice>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
