"use client";

import type { ReactNode } from "react";
import { BusyButton, DishLines } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";
import type {
  BoardOrderDTO,
  BoardPaymentDTO,
  BoardWaiterCallDTO,
  WaiterBoardData,
} from "@/lib/staff-board-data";
import { type StaffCopy, waitedFor } from "@/lib/staff-copy";
import type { WaiterCopy } from "@/lib/waiter-copy";

const PREP_CHOICES = [10, 15, 20, 30];

export type WaiterActions = {
  isBusy: (id: string, step?: string) => boolean;
  serve: (order: BoardOrderDTO) => void;
  confirm: (order: BoardOrderDTO) => void;
  askDecline: (order: BoardOrderDTO) => void;
  onWay: (call: BoardWaiterCallDTO) => void;
  finishCall: (call: BoardWaiterCallDTO) => void;
  markPaid: (payment: BoardPaymentDTO) => void;
  askPaidClose: (payment: BoardPaymentDTO) => void;
};

function Group({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section>
      <h2 className="font-semibold text-(--accent-text)">
        {title} ({count})
      </h2>
      <ul className="mt-2 space-y-3">{children}</ul>
    </section>
  );
}

function Card({
  table,
  detail,
  aside,
  children,
}: {
  table: string;
  detail: string;
  aside: string;
  children: ReactNode;
}) {
  return (
    <li className="space-y-3 rounded-2xl border border-(--border-subtle) bg-(--surface) p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">{table}</h3>
          <p className="leading-snug">{detail}</p>
        </div>
        <p className="type-small shrink-0 pt-0.5 text-(--text-muted) tabular-nums">
          {aside}
        </p>
      </div>
      {children}
    </li>
  );
}

export function WaiterTasks({
  board,
  nowMs,
  t,
  common,
  prepByOrder,
  onPrep,
  actions,
}: {
  board: WaiterBoardData;
  nowMs: number;
  t: WaiterCopy;
  common: StaffCopy;
  prepByOrder: Record<string, number>;
  onPrep: (orderId: string, minutes: number) => void;
  actions: WaiterActions;
}) {
  const { isBusy } = actions;
  // The board sends payments newest first; the longest wait should lead.
  const payments = [...board.pendingPayments].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const orderLabel = (order: BoardOrderDTO) =>
    `${common.order} #${order.orderNumber}`;

  return (
    <div className="space-y-8">
      <Group title={t.ready} count={board.readyOrders.length}>
        {board.readyOrders.map((order) => (
          <Card
            key={order.id}
            table={order.tableLabel}
            detail={orderLabel(order)}
            aside={waitedFor(order.readyAt ?? order.createdAt, nowMs, common)}
          >
            <DishLines items={order.items} t={common} foldAfter={8} />
            <div className="flex justify-end">
              <BusyButton
                busy={isBusy(order.id)}
                onClick={() => actions.serve(order)}
                className="is-primary flex-1 sm:min-w-44 sm:flex-none"
              >
                {t.served}
              </BusyButton>
            </div>
          </Card>
        ))}
      </Group>

      <Group title={t.calls} count={board.waiterCalls.length}>
        {board.waiterCalls.map((call) => {
          const open = call.status === "OPEN";
          return (
            <Card
              key={call.id}
              table={call.tableLabel}
              detail={t.call[call.callType] ?? t.call.GENERAL}
              aside={waitedFor(call.createdAt, nowMs, common)}
            >
              {call.note && <p>“{call.note}”</p>}
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                {open ? (
                  <BusyButton
                    busy={isBusy(call.id)}
                    spinning={isBusy(call.id, "way")}
                    onClick={() => actions.onWay(call)}
                    className="flex-1 sm:min-w-44 sm:flex-none"
                  >
                    {t.onWay}
                  </BusyButton>
                ) : (
                  <p className="flex-1 font-semibold leading-snug text-(--accent-text)">
                    {t.someoneOnWay}
                  </p>
                )}
                <BusyButton
                  busy={isBusy(call.id)}
                  spinning={isBusy(call.id, "done")}
                  onClick={() => actions.finishCall(call)}
                  className="is-primary flex-1 sm:min-w-44 sm:flex-none"
                >
                  {t.done}
                </BusyButton>
              </div>
            </Card>
          );
        })}
      </Group>

      <Group title={t.orders} count={board.pendingOrders.length}>
        {board.pendingOrders.map((order) => {
          const prep = prepByOrder[order.id] ?? 15;
          return (
            <Card
              key={order.id}
              table={order.tableLabel}
              detail={orderLabel(order)}
              aside={waitedFor(order.createdAt, nowMs, common)}
            >
              {order.notes && (
                <p className="ui-notice is-warn block!">
                  <span className="font-semibold">{t.guestNote}:</span>{" "}
                  {order.notes}
                </p>
              )}
              <DishLines items={order.items} t={common} prices />
              <p className="flex justify-between gap-4 border-t border-(--border-subtle) pt-3 font-semibold">
                <span>{t.total}</span>
                <span className="tabular-nums">
                  {formatTaka(order.totalAmount)}
                </span>
              </p>
              <div role="group" aria-label={t.cookTime}>
                <p className="type-small text-(--text-muted)">{t.cookTime}</p>
                <div className="mt-1 grid grid-cols-4 gap-2">
                  {PREP_CHOICES.map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      aria-pressed={prep === minutes}
                      onClick={() => onPrep(order.id, minutes)}
                      className="ui-choice px-0! tabular-nums"
                    >
                      {minutes}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 sm:justify-end">
                <BusyButton
                  busy={isBusy(order.id)}
                  spinning={false}
                  onClick={() => actions.askDecline(order)}
                >
                  {t.decline}
                </BusyButton>
                <BusyButton
                  busy={isBusy(order.id)}
                  onClick={() => actions.confirm(order)}
                  className="is-primary flex-1 sm:min-w-44 sm:flex-none"
                >
                  {t.confirm}
                </BusyButton>
              </div>
            </Card>
          );
        })}
      </Group>

      <Group title={t.payments} count={payments.length}>
        {payments.map((payment) => (
          <Card
            key={payment.id}
            table={payment.tableLabel}
            detail={t.method[payment.method] ?? payment.method}
            aside={waitedFor(payment.createdAt, nowMs, common)}
          >
            <p className="font-semibold tabular-nums">
              {formatTaka(payment.amount)}
            </p>
            {payment.gatewayRef && (
              <p>
                <span className="text-(--text-muted)">{t.txn}</span>{" "}
                {payment.gatewayRef}
              </p>
            )}
            <div className="flex flex-wrap gap-3 sm:justify-end">
              <BusyButton
                busy={isBusy(payment.id)}
                spinning={false}
                onClick={() => actions.askPaidClose(payment)}
                className="flex-auto sm:flex-none"
              >
                {t.paidClose}
              </BusyButton>
              <BusyButton
                busy={isBusy(payment.id)}
                onClick={() => actions.markPaid(payment)}
                className="is-primary flex-auto sm:min-w-44 sm:flex-none"
              >
                {t.paid}
              </BusyButton>
            </div>
          </Card>
        ))}
      </Group>
    </div>
  );
}
