"use client";

import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Notice, Sheet } from "@/components/ui/app-kit";
import { BusyButton, DishLines } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";
import type { BoardOrderDTO, BoardTableDTO } from "@/lib/staff-board-data";
import { type StaffCopy, waitedFor } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";
import type { WaiterCopy } from "@/lib/waiter-copy";

/** Work for this table that is handled in the to-do list. */
function waitingElsewhere(
  table: BoardTableDTO,
  payments: number,
  t: WaiterCopy,
) {
  return [
    table.openCallCount > 0 && t.count.calls(table.openCallCount),
    table.pendingCount > 0 && t.count.pending(table.pendingCount),
    payments > 0 && t.count.payments(payments),
  ].filter(Boolean);
}

/**
 * The bill is paid and all food is served, but the table is still open. The
 * guests may have left, and the next ones would land in the same bill.
 */
export function isPaidAndOpen(table: BoardTableDTO, payments: number) {
  return (
    table.activeSession !== null &&
    table.totalBillAmount > 0 &&
    payments === 0 &&
    table.dueAmount <= 0 &&
    table.refundDue <= 0 &&
    table.pendingCount + table.preparingCount + table.readyCount === 0
  );
}

export function WaiterTables({
  tables,
  paymentsByTable,
  nowMs,
  t,
  common,
  onOpen,
}: {
  tables: BoardTableDTO[];
  paymentsByTable: Map<string, number>;
  nowMs: number;
  t: WaiterCopy;
  common: StaffCopy;
  onOpen: (tableId: string) => void;
}) {
  if (tables.length === 0) return <p>{t.noTables}</p>;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
      {tables.map((table) => {
        const payments = paymentsByTable.get(table.id) ?? 0;
        const waiting = [
          table.refundDue > 0 && t.refundHere(formatTaka(table.refundDue)),
          table.readyCount > 0 && t.count.ready(table.readyCount),
          ...waitingElsewhere(table, payments, t),
        ].filter(Boolean);
        const paid = waiting.length === 0 && isPaidAndOpen(table, payments);
        const paidAt = paid && table.latestPayment?.paidAt;

        return (
          <li key={table.id}>
            <button
              type="button"
              onClick={() => onOpen(table.id)}
              className={cn(
                "flex h-full min-h-28 w-full flex-col items-start rounded-2xl border p-3 text-left",
                waiting.length > 0
                  ? "border-(--warn-text) bg-(--warn-bg)"
                  : paid
                    ? "border-(--accent-text) bg-[color-mix(in_oklab,var(--accent-text)_14%,var(--surface))] ring-1 ring-(--accent-text)"
                    : table.activeSession
                      ? "border-(--border-control) bg-(--surface)"
                      : "border-(--border-subtle)",
              )}
            >
              <span className="w-full font-semibold leading-snug">
                {table.tableLabel}
              </span>
              <span
                className={cn(
                  "w-full leading-snug",
                  waiting.length > 0
                    ? "text-(--warn-text)"
                    : paid
                      ? "font-semibold text-(--accent-text)"
                      : "text-(--text-muted)",
                )}
              >
                {paid && (
                  <CircleCheck
                    aria-hidden
                    className="mr-1 inline size-4 align-[-0.15em]"
                  />
                )}
                {waiting.length > 0
                  ? waiting.join(", ")
                  : paid
                    ? t.paidOpen
                    : table.activeSession
                      ? table.activeSession.status === "CONFIRMED_ACTIVE"
                        ? t.dining
                        : t.browsing
                      : table.isReserved
                        ? t.reserved
                        : t.free}
              </span>
              {paidAt && (
                <span className="type-small tabular-nums">
                  {t.sincePaid(waitedFor(paidAt, nowMs, common))}
                </span>
              )}
              <span className="type-small mt-auto pt-2 tabular-nums">
                {table.totalBillAmount > 0
                  ? formatTaka(table.totalBillAmount)
                  : t.seats(table.capacity)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function WaiterTableSheet({
  table,
  payments,
  nowMs,
  t,
  common,
  error,
  isBusy,
  onServe,
  onTake,
  onRefund,
  onAskClose,
  onClose,
}: {
  table: BoardTableDTO;
  payments: number;
  nowMs: number;
  t: WaiterCopy;
  common: StaffCopy;
  error: ReactNode;
  isBusy: (id: string) => boolean;
  onServe: (order: BoardOrderDTO) => void;
  onTake: () => void;
  onRefund: () => void;
  onAskClose: () => void;
  onClose: () => void;
}) {
  const session = table.activeSession;
  const waiting = waitingElsewhere(table, payments, t);
  const paid = isPaidAndOpen(table, payments);
  return (
    <Sheet
      title={table.tableLabel}
      closeLabel={common.close}
      onClose={onClose}
      footer={
        session && (
          <button
            type="button"
            onClick={onAskClose}
            className={cn("ui-button w-full", paid && "is-primary")}
          >
            {t.closeTable}
          </button>
        )
      }
    >
      <p className="text-(--text-muted)">
        {t.seats(table.capacity)}
        {table.isReserved && `, ${t.reserved}`}
        {session &&
          `. ${t.since} ${t.ago(waitedFor(session.startedAt, nowMs, common))}`}
      </p>

      {!session ? (
        <p className="mt-4">{t.freeText}</p>
      ) : (
        <div className="mt-4 space-y-5">
          {error}
          {waiting.length > 0 && (
            <Notice tone="warn">{t.waitingHere(waiting.join(", "))}</Notice>
          )}
          {paid && <Notice>{t.paidOpenText}</Notice>}
          {table.orders.length === 0 ? (
            <p>{t.noOrders}</p>
          ) : (
            <>
              <p className="flex justify-between gap-4 font-semibold">
                <span>{t.total}</span>
                <span className="tabular-nums">
                  {formatTaka(table.totalBillAmount)}
                </span>
              </p>
              {table.dueAmount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p>
                    {t.due}{" "}
                    <span className="font-semibold tabular-nums">
                      {formatTaka(table.dueAmount)}
                    </span>
                  </p>
                  <button type="button" onClick={onTake} className="ui-button">
                    {t.take}
                  </button>
                </div>
              )}
              {table.refundDue > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="text-(--warn-text)">
                    {t.refund}{" "}
                    <span className="font-semibold tabular-nums">
                      {formatTaka(table.refundDue)}
                    </span>
                  </p>
                  <button type="button" onClick={onRefund} className="ui-button">
                    {t.refundDo}
                  </button>
                </div>
              )}
              <ul className="space-y-5">
                {table.orders.map((order) => (
                  <li
                    key={order.id}
                    className="space-y-2 border-t border-(--border-subtle) pt-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-semibold leading-snug">
                          {common.order} #{order.orderNumber}
                        </h3>
                        <p
                          className={cn(
                            "leading-snug",
                            order.status === "CANCELLED"
                              ? "text-(--danger-text)"
                              : "text-(--accent-text)",
                          )}
                        >
                          {common.status[order.status] ?? order.status}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 tabular-nums",
                          order.status === "CANCELLED" && "line-through",
                        )}
                      >
                        {formatTaka(order.totalAmount)}
                      </span>
                    </div>
                    <DishLines items={order.items} t={common} foldAfter={8} />
                    {order.status === "READY" && (
                      <BusyButton
                        busy={isBusy(order.id)}
                        onClick={() => onServe(order)}
                        className="is-primary w-full"
                      >
                        {t.served}
                      </BusyButton>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
