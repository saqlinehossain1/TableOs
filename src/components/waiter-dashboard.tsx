"use client";

import { LayoutGrid, ListChecks } from "lucide-react";
import { useState } from "react";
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
import { CloseTableSheet, TakePaymentSheet } from "@/components/waiter-money";
import { WaiterTableSheet, WaiterTables } from "@/components/waiter-tables";
import { type WaiterActions, WaiterTasks } from "@/components/waiter-tasks";
import { formatTaka } from "@/lib/money";
import type { BoardPaymentDTO, WaiterBoardData } from "@/lib/staff-board-data";
import { STAFF_COPY } from "@/lib/staff-copy";
import type { UnpaidReason } from "@/lib/unpaid";
import { cn } from "@/lib/utils";
import { WAITER_COPY } from "@/lib/waiter-copy";

type OpenSheet =
  | { kind: "table"; tableId: string }
  | { kind: "take"; tableId: string }
  | { kind: "refund"; tableId: string }
  | { kind: "decline"; orderId: string }
  | { kind: "close"; tableId: string; payment?: BoardPaymentDTO };

/** Everything that needs a waiter. */
function taskIds(board: WaiterBoardData): string[] {
  return [
    ...board.readyOrders.map((order) => `ready:${order.id}`),
    ...board.waiterCalls.map((call) => `call:${call.id}`),
    ...board.pendingOrders.map((order) => `order:${order.id}`),
    ...board.pendingPayments.map((payment) => `payment:${payment.id}`),
  ];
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
  const prefs = useStaffPrefs("waiter");
  const { lang } = prefs;
  const t = WAITER_COPY[lang];
  const common = STAFF_COPY[lang];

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
    url: "/api/staff/board",
    everyMs: 5_000,
    chime: "waiter",
    sound: prefs.sound,
    common,
    alertIds: taskIds,
  });

  const [tab, setTab] = useState<"tasks" | "tables">("tasks");
  const [prepByOrder, setPrepByOrder] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState<OpenSheet | null>(null);

  const taskCount = taskIds(board).length;
  useTabTitle(taskCount, `Waiter, ${restaurant.name}`, nowMs);

  const setOrder = (
    order: { id: string },
    status: "CONFIRMED" | "SERVED" | "CANCELLED",
    done: string,
    estimatedPrepMins?: number,
  ) =>
    run(order.id, status, `/api/staff/orders/${order.id}`, {
      method: "PATCH",
      body: { status, estimatedPrepMins },
    }, done);

  const setCall = (id: string, status: string, step: string, done: string) =>
    run(id, step, `/api/staff/waiter-calls/${id}`, {
      method: "PATCH",
      body: { status },
    }, done);

  const setPaid = (
    payment: BoardPaymentDTO,
    closeSession: boolean,
    done: string,
    unpaidReason?: UnpaidReason,
  ) =>
    run(payment.id, "paid", `/api/staff/payments/${payment.id}`, {
      method: "PATCH",
      body: { status: "PAID", closeSession, unpaidReason },
    }, done);

  function openSheet(next: OpenSheet) {
    clearMessage();
    setSheet(next);
  }

  const actions: WaiterActions = {
    isBusy,
    serve: (order) =>
      void setOrder(order, "SERVED", t.servedDone(order.orderNumber)),
    confirm: (order) =>
      void setOrder(
        order,
        "CONFIRMED",
        t.confirmed(order.orderNumber),
        prepByOrder[order.id] ?? 15,
      ),
    askDecline: (order) => openSheet({ kind: "decline", orderId: order.id }),
    onWay: (call) =>
      void setCall(call.id, "ACKNOWLEDGED", "way", t.onWayDone),
    finishCall: (call) =>
      void setCall(call.id, "RESOLVED", "done", t.callDone(call.tableLabel)),
    markPaid: (payment) =>
      void setPaid(
        payment,
        false,
        t.paidDone(formatTaka(payment.amount), payment.tableLabel),
      ),
    askPaidClose: (payment) =>
      openSheet({ kind: "close", tableId: payment.tableId, payment }),
  };

  const paymentsByTable = new Map<string, number>();
  for (const { tableId } of board.pendingPayments) {
    paymentsByTable.set(tableId, (paymentsByTable.get(tableId) ?? 0) + 1);
  }

  const sheetTable =
    sheet && sheet.kind !== "decline"
      ? board.tables.find((table) => table.id === sheet.tableId)
      : undefined;
  const declining =
    sheet?.kind === "decline"
      ? board.pendingOrders.find((order) => order.id === sheet.orderId)
      : undefined;
  const sheetError = message && !message.ok && (
    <Notice tone="danger">{message.text}</Notice>
  );

  return (
    <div className="app-screen pb-28 lg:pb-12" lang={lang}>
      <StaffHeader
        screen="waiter"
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

        <div className="grid items-start gap-8 lg:grid-cols-[7fr_5fr]">
          <div className={cn("min-w-0", tab !== "tasks" && "max-lg:hidden")}>
            <StaffTitle titleRef={titleRef}>{t.todo(taskCount)}</StaffTitle>
            <div className="mt-4">
              {taskCount === 0 ? (
                <p className="text-(--text-muted)">{t.allDone}</p>
              ) : (
                <WaiterTasks
                  board={board}
                  nowMs={nowMs}
                  t={t}
                  common={common}
                  prepByOrder={prepByOrder}
                  onPrep={(orderId, minutes) =>
                    setPrepByOrder((all) => ({ ...all, [orderId]: minutes }))
                  }
                  actions={actions}
                />
              )}
            </div>
          </div>

          <section className={cn("min-w-0", tab !== "tables" && "max-lg:hidden")}>
            <h2 className="type-title">{t.tables}</h2>
            <div className="mt-4">
              <WaiterTables
                tables={board.tables}
                paymentsByTable={paymentsByTable}
                nowMs={nowMs}
                t={t}
                common={common}
                onOpen={(tableId) => openSheet({ kind: "table", tableId })}
              />
            </div>
          </section>
        </div>
      </main>

      <StaffFooter
        message={sheet ? null : message}
        onDismiss={clearMessage}
        common={common}
        label={t.views}
        active={tab}
        onTab={setTab}
        tabs={[
          { id: "tasks", label: t.todoTab, icon: ListChecks, count: taskCount },
          { id: "tables", label: t.tables, icon: LayoutGrid },
        ]}
      />

      {sheet?.kind === "table" && sheetTable && (
        <WaiterTableSheet
          key="table"
          table={sheetTable}
          payments={paymentsByTable.get(sheetTable.id) ?? 0}
          nowMs={nowMs}
          t={t}
          common={common}
          error={sheetError}
          isBusy={isBusy}
          onServe={actions.serve}
          onTake={() => openSheet({ kind: "take", tableId: sheetTable.id })}
          onRefund={() => openSheet({ kind: "refund", tableId: sheetTable.id })}
          onAskClose={() =>
            openSheet({ kind: "close", tableId: sheetTable.id })
          }
          onClose={() => setSheet(null)}
        />
      )}

      {declining && (
        <Sheet
          key="decline"
          title={t.declineTitle(declining.orderNumber)}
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
                busy={isBusy(declining.id)}
                onClick={() =>
                  void setOrder(
                    declining,
                    "CANCELLED",
                    t.declined(declining.orderNumber),
                  ).then((ok) => ok && setSheet(null))
                }
                className="is-danger flex-1"
              >
                {t.declineYes}
              </BusyButton>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="font-semibold">{declining.tableLabel}</p>
            <p>{t.declineText}</p>
            {sheetError}
          </div>
        </Sheet>
      )}

      {(sheet?.kind === "take" || sheet?.kind === "refund") &&
        sheetTable?.activeSession && (
        <TakePaymentSheet
          key={sheet.kind}
          refund={sheet.kind === "refund"}
          table={sheetTable}
          t={t}
          common={common}
          error={sheetError}
          busy={isBusy(sheetTable.activeSession.id)}
          onBack={() => openSheet({ kind: "table", tableId: sheetTable.id })}
          onConfirm={(method) => {
            const session = sheetTable.activeSession;
            if (!session) return;
            const { refundDue, dueAmount, tableLabel } = sheetTable;
            const back = sheet.kind === "refund";
            void run(
              session.id,
              "take",
              `/api/staff/sessions/${session.id}/${back ? "refund" : "payment"}`,
              { method: "POST", body: { method } },
              back
                ? t.refundDone(formatTaka(refundDue), tableLabel)
                : t.paidDone(formatTaka(dueAmount), tableLabel),
            ).then((ok) => ok && setSheet(null));
          }}
        />
      )}

      {sheet?.kind === "close" && sheetTable?.activeSession && (
        <CloseTableSheet
          key="close"
          table={sheetTable}
          payment={sheet.payment}
          t={t}
          common={common}
          error={sheetError}
          busy={isBusy(sheet.payment?.id ?? sheetTable.activeSession.id)}
          onBack={() =>
            sheet.payment
              ? setSheet(null)
              : openSheet({ kind: "table", tableId: sheetTable.id })
          }
          onConfirm={(unpaidReason) => {
            const done = t.closed(sheetTable.tableLabel);
            const session = sheetTable.activeSession;
            if (!session) return;
            void (
              sheet.payment
                ? setPaid(sheet.payment, true, done, unpaidReason)
                : run(session.id, "close", `/api/staff/sessions/${session.id}/close`, { method: "POST", body: { unpaidReason } }, done)
            ).then((ok) => ok && setSheet(null));
          }}
        />
      )}
    </div>
  );
}
