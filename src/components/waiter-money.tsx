"use client";

import { type ReactNode, useState } from "react";
import { Choices, Notice, Sheet } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";
import type { BoardPaymentDTO, BoardTableDTO } from "@/lib/staff-board-data";
import type { StaffCopy } from "@/lib/staff-copy";
import {
  TAKEN_METHODS,
  type TakenMethod,
  UNPAID_REASONS,
  type UnpaidReason,
} from "@/lib/unpaid";
import type { WaiterCopy } from "@/lib/waiter-copy";

type MoneySheetProps = {
  table: BoardTableDTO;
  t: WaiterCopy;
  common: StaffCopy;
  error: ReactNode;
  busy: boolean;
  onBack: () => void;
};

/**
 * Money that changed hands without the phone: from the guest to the waiter, or
 * back to the guest when `refund` is set.
 */
export function TakePaymentSheet({
  refund = false,
  table,
  t,
  common,
  error,
  busy,
  onBack,
  onConfirm,
}: MoneySheetProps & {
  refund?: boolean;
  onConfirm: (method: TakenMethod) => void;
}) {
  const amount = refund ? table.refundDue : table.dueAmount;
  const [method, setMethod] = useState<TakenMethod>("PHYSICAL_CASH");
  return (
    <Sheet
      title={(refund ? t.refundTitle : t.takeTitle)(table.tableLabel)}
      closeLabel={common.close}
      onClose={onBack}
      footer={
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onBack} className="ui-button flex-1">
            {common.cancel}
          </button>
          <BusyButton
            busy={busy}
            disabled={amount <= 0}
            onClick={() => onConfirm(method)}
            className="is-primary flex-1"
          >
            {(refund ? t.refundYes : t.takeYes)(formatTaka(amount))}
          </BusyButton>
        </div>
      }
    >
      <div className="space-y-4">
        <p>{refund ? t.refundText : t.takeText}</p>
        <Choices
          label={refund ? t.refundHow : t.takeHow}
          showLabel
          value={method}
          onChange={setMethod}
          options={TAKEN_METHODS.map((id) => ({ id, label: t.method[id] }))}
        />
        {error}
      </div>
    </Sheet>
  );
}

export function CloseTableSheet({
  table,
  payment,
  t,
  common,
  error,
  busy,
  onBack,
  onConfirm,
}: MoneySheetProps & {
  payment?: BoardPaymentDTO;
  onConfirm: (unpaidReason?: UnpaidReason) => void;
}) {
  const [reason, setReason] = useState<UnpaidReason | null>(null);
  const unfinished = table.pendingCount + table.preparingCount;
  const total = formatTaka(table.totalBillAmount);
  const left = table.unpaidAtClose - (payment?.amount ?? 0);
  // Less than one taka is loose change, so the server does not ask about it.
  const isUnpaid = left >= 1;
  // The guest would lose money, so the server refuses this until it is settled.
  const owesGuest = left <= -0.01;
  return (
    <Sheet
      title={t.closeTitle(table.tableLabel)}
      closeLabel={common.close}
      onClose={onBack}
      footer={
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onBack} className="ui-button flex-1">
            {common.cancel}
          </button>
          <BusyButton
            busy={busy}
            disabled={owesGuest || (isUnpaid && !reason)}
            onClick={() => onConfirm(isUnpaid && reason ? reason : undefined)}
            className="is-danger flex-1"
          >
            {payment ? t.paidClose : isUnpaid ? t.closeUnpaid : t.closeTable}
          </BusyButton>
        </div>
      }
    >
      <div className="space-y-3">
        {payment && (
          <p>{t.closePayment(formatTaka(payment.amount), total)}</p>
        )}
        {isUnpaid && (
          <>
            <Notice tone="warn">{t.unpaid(formatTaka(left))}</Notice>
            <Choices<UnpaidReason | "">
              label={t.unpaidWhy}
              showLabel
              value={reason ?? ""}
              onChange={(id) => id && setReason(id)}
              options={UNPAID_REASONS.map((id) => ({
                id,
                label: t.unpaidReason[id],
              }))}
            />
          </>
        )}
        {owesGuest && (
          <Notice tone="danger">
            {table.refundDue > 0
              ? t.closeRefund(formatTaka(table.refundDue))
              : t.closeCooking}
          </Notice>
        )}
        {unfinished > 0 && !owesGuest && (
          <Notice tone="warn">{t.closeCancels(unfinished)}</Notice>
        )}
        {table.readyCount > 0 && <p>{t.closeServes(table.readyCount)}</p>}
        <p>{t.closeText}</p>
        {error}
      </div>
    </Sheet>
  );
}
