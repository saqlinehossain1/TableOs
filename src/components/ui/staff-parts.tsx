"use client";

import type { ReactNode } from "react";
import { ButtonSpinner } from "@/components/ui/loaders";
import { formatTaka } from "@/lib/money";
import type { BoardOrderItemDTO } from "@/lib/staff-board-data";
import type { StaffCopy } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

/** Dishes with size and note, since both change what lands on the table. */
export function DishLines({
  items,
  t,
  prices = false,
  foldAfter,
}: {
  items: BoardOrderItemDTO[];
  t: StaffCopy;
  prices?: boolean;
  foldAfter?: number;
}) {
  const list = (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.id} className="flex justify-between gap-4">
          <div className="min-w-0">
            <p className="leading-snug">
              {item.quantity} × {item.nameSnapshot}
              {item.variantNameSnapshot && ` (${item.variantNameSnapshot})`}
            </p>
            {item.specialInstructions && (
              <p className="leading-snug text-(--warn-text)">
                “{item.specialInstructions}”
              </p>
            )}
          </div>
          {prices && (
            <span className="shrink-0 tabular-nums text-(--text-muted)">
              {formatTaka(item.unitPriceSnapshot * item.quantity)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );

  if (!foldAfter || items.length <= foldAfter) return list;
  return (
    <details>
      <summary className="min-h-11 cursor-pointer content-center font-semibold">
        {t.dishes(items.length)}
      </summary>
      <div className="pt-1">{list}</div>
    </details>
  );
}

export function BusyButton({
  busy,
  spinning = busy,
  disabled = false,
  onClick,
  className,
  children,
}: {
  busy: boolean;
  spinning?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={busy || disabled}
      onClick={onClick}
      className={cn("ui-button", className)}
    >
      {spinning && <ButtonSpinner />}
      {children}
    </button>
  );
}
