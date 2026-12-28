"use client";

import { Check } from "lucide-react";
import { BusyButton, DishLines } from "@/components/ui/staff-parts";
import { type KitchenCopy, ticketTiming } from "@/lib/kitchen-copy";
import type { BoardOrderDTO } from "@/lib/staff-board-data";
import { type StaffCopy, waitedFor } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

export type Lane = "CONFIRMED" | "PREPARING" | "READY";

export function KitchenTicket({
  order,
  lane,
  nowMs,
  t,
  common,
  done,
  onToggleDish,
  busy,
  onAdvance,
  onAskCancel,
  onDrag,
}: {
  order: BoardOrderDTO;
  lane: Lane;
  nowMs: number;
  t: KitchenCopy;
  common: StaffCopy;
  done: Record<string, boolean>;
  onToggleDish: (lineId: string) => void;
  busy: boolean;
  onAdvance: () => void;
  onAskCancel: () => void;
  onDrag: (dragging: boolean) => void;
}) {
  const cooking = lane !== "READY";
  const { promised, lateBy } = ticketTiming(order, nowMs);
  const late = cooking && lateBy > 0;
  const since = cooking
    ? (order.confirmedAt ?? order.createdAt)
    : (order.readyAt ?? order.createdAt);

  return (
    <li
      draggable={cooking && !busy}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", order.id);
        event.dataTransfer.effectAllowed = "move";
        onDrag(true);
      }}
      onDragEnd={() => onDrag(false)}
      className={cn(
        "min-w-0 space-y-3 rounded-2xl border bg-(--surface) p-4",
        late ? "border-(--danger-text)" : "border-(--border-subtle)",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">{order.tableLabel}</h3>
          <p className="leading-snug">
            {common.order} #{order.orderNumber}
          </p>
        </div>
        <div className="shrink-0 text-right leading-snug tabular-nums">
          <p className="font-semibold">{waitedFor(since, nowMs, common)}</p>
          {cooking && (
            <p
              className={cn(
                late
                  ? "font-semibold text-(--danger-text)"
                  : "type-small text-(--text-muted)",
              )}
            >
              {late ? t.late(lateBy) : t.promised(promised)}
            </p>
          )}
        </div>
      </div>

      {order.notes && (
        <p className="ui-notice is-warn block!">
          <span className="font-semibold">{t.tableNote}:</span> {order.notes}
        </p>
      )}

      {cooking ? (
        <ul className="border-t border-(--border-subtle)">
          {order.items.map((line) => {
            const ticked = Boolean(done[line.id]);
            return (
              <li key={line.id} className="border-b border-(--border-subtle)">
                <button
                  type="button"
                  aria-pressed={ticked}
                  onClick={() => onToggleDish(line.id)}
                  className={cn(
                    "flex min-h-12 w-full items-start gap-3 py-2.5 text-left leading-snug",
                    ticked && "text-(--text-muted)",
                  )}
                >
                  <span className="min-w-8 shrink-0 font-semibold tabular-nums">
                    {line.quantity} ×
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block", ticked && "line-through")}>
                      {line.nameSnapshot}
                      {line.variantNameSnapshot &&
                        ` (${line.variantNameSnapshot})`}
                    </span>
                    {line.specialInstructions && (
                      <span
                        className={cn("block", !ticked && "text-(--warn-text)")}
                      >
                        “{line.specialInstructions}”
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-md border",
                      ticked
                        ? "border-transparent bg-(--accent-contrast) text-(--photo-ink)"
                        : "border-(--border-control)",
                    )}
                  >
                    {ticked && <Check className="h-4 w-4" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <DishLines items={order.items} t={common} foldAfter={6} />
      )}

      {cooking && (
        <div className="flex flex-wrap gap-3">
          {lane === "CONFIRMED" && (
            <BusyButton busy={busy} spinning={false} onClick={onAskCancel}>
              {t.cancel}
            </BusyButton>
          )}
          <BusyButton
            busy={busy}
            onClick={onAdvance}
            className="is-primary flex-1"
          >
            {lane === "CONFIRMED" ? t.start : t.ready}
          </BusyButton>
        </div>
      )}
    </li>
  );
}
