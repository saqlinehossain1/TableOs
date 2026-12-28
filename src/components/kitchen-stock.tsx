"use client";

import { type ReactNode, useState } from "react";
import { Sheet } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import type { KitchenCopy } from "@/lib/kitchen-copy";
import type { KitchenMenuStockItemDTO } from "@/lib/staff-board-data";
import type { StaffCopy } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

export function KitchenStockSheet({
  items,
  t,
  common,
  status,
  isBusy,
  onToggle,
  onClose,
}: {
  items: KitchenMenuStockItemDTO[];
  t: KitchenCopy;
  common: StaffCopy;
  status: ReactNode;
  isBusy: (id: string) => boolean;
  onToggle: (item: KitchenMenuStockItemDTO) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [onlyOut, setOnlyOut] = useState(false);
  const soldOut = items.filter((item) => !item.isAvailable);
  const query = search.trim().toLowerCase();
  const shown = (onlyOut ? soldOut : items).filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.categoryName.toLowerCase().includes(query),
  );

  return (
    <Sheet
      title={t.stock}
      closeLabel={common.close}
      onClose={onClose}
      footer={status || undefined}
    >
      {items.length === 0 ? (
        <p>{t.noDishes}</p>
      ) : (
        <>
          <p className="text-(--text-muted)">{t.stockHint}</p>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t.search}
            placeholder={t.search}
            className="ui-input mt-4"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!onlyOut}
              onClick={() => setOnlyOut(false)}
              className="ui-choice"
            >
              {t.all}
            </button>
            <button
              type="button"
              aria-pressed={onlyOut}
              onClick={() => setOnlyOut(true)}
              className="ui-choice"
            >
              {t.soldOut} ({soldOut.length})
            </button>
          </div>
          {shown.length === 0 ? (
            <p className="mt-5">
              {query ? t.noMatch(search.trim()) : t.noneOut}
            </p>
          ) : (
            <ul className="mt-2">
              {shown.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-(--border-subtle) py-3"
                >
                  <div className="min-w-0 flex-[1_1_9rem] leading-snug">
                    <p>{item.name}</p>
                    <p
                      className={cn(
                        item.isAvailable
                          ? "type-small text-(--text-muted)"
                          : "font-semibold text-(--danger-text)",
                      )}
                    >
                      {item.isAvailable ? item.categoryName : t.soldOut}
                    </p>
                  </div>
                  <BusyButton
                    busy={isBusy(item.id)}
                    onClick={() => onToggle(item)}
                    className="shrink-0"
                  >
                    {item.isAvailable ? t.markOut : t.putBack}
                    <span className="sr-only">, {item.name}</span>
                  </BusyButton>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Sheet>
  );
}
