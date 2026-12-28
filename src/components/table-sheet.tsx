"use client";

import { Download, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import type { TableDTO } from "@/components/table-manager";
import {
  Field,
  FormSheet,
  SwitchRow,
  useSend,
} from "@/components/ui/admin-parts";
import { BusyButton } from "@/components/ui/staff-parts";
import { Choices, Notice } from "@/components/ui/app-kit";

/** Adds a table, or changes one. */
export function TableSheet({
  table,
  others,
  menuUrl,
  qrCode,
  onDownload,
  onClose,
  onSaved,
  onSwapped,
  onNewQr,
  onDelete,
}: {
  table: TableDTO | null;
  others: TableDTO[];
  menuUrl: string;
  qrCode: string | undefined;
  onDownload: () => void;
  onClose: () => void;
  onSaved: (table: TableDTO, isNew: boolean) => void;
  onSwapped: (tables: TableDTO[], text: string, ok: boolean) => void;
  onNewQr: () => void;
  /** Missing for a manager, who may only turn a table off. */
  onDelete?: () => void;
}) {
  const { t } = useAdmin();
  const words = t.tables;
  const send = useSend();
  const [initial] = useState({
    label: table?.tableLabel ?? "",
    seats: String(table?.capacity ?? 4),
    type: table?.tableType ?? ("REGULAR" as const),
    shape: table?.shape ?? ("SQUARE" as const),
    reserved: table?.isReserved ?? false,
    active: table?.isActive ?? true,
  });
  const [form, setForm] = useState(initial);
  const set = (patch: Partial<typeof form>) => setForm((old) => ({ ...old, ...patch }));

  async function submit(): Promise<string | null> {
    const body = {
      tableLabel: form.label.trim(),
      capacity: Number(form.seats) || 4,
      tableType: form.type,
      shape: form.shape,
    };
    const result = table
      ? await send<{ table: TableDTO }>(
          "PATCH",
          `/api/admin/tables/${table.id}`,
          { ...body, isReserved: form.reserved, isActive: form.active },
          { 403: words.full, 409: words.busy },
        )
      : await send<{ table: TableDTO }>("POST", "/api/admin/tables", body, {
          403: words.full,
        });
    if (!result.data) return result.error;
    onSaved(result.data.table, !table);
    return null;
  }

  return (
    <FormSheet
      title={table ? table.tableLabel : words.add}
      submitLabel={table ? t.save : words.add}
      dirty={JSON.stringify(form) !== JSON.stringify(initial)}
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Field label={words.name}>
          <input
            required
            maxLength={30}
            value={form.label}
            onChange={(event) => set({ label: event.target.value })}
            placeholder={words.nameHint}
            className="ui-input"
          />
        </Field>
        <Field label={words.seatsLabel}>
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            value={form.seats}
            onChange={(event) => set({ seats: event.target.value })}
            className="ui-input tabular-nums"
          />
        </Field>
      </div>
      <Choices
        showLabel
        label={words.shape}
        value={form.shape}
        onChange={(shape) => set({ shape })}
        options={(["SQUARE", "ROUND", "RECTANGLE"] as const).map((id) => ({
          id,
          label: words.shapes[id],
        }))}
      />
      <Choices
        showLabel
        label={words.type}
        value={form.type}
        onChange={(type) => set({ type })}
        options={[
          { id: "REGULAR", label: words.regular },
          { id: "VIP", label: words.vip },
        ]}
      />

      {table && (
        <>
          <div className="divide-y divide-(--border-subtle) border-y border-(--border-subtle)">
            <SwitchRow
              label={words.isReserved}
              checked={form.reserved}
              onChange={(reserved) => set({ reserved })}
            />
            <SwitchRow
              label={words.isActive}
              checked={form.active}
              onChange={(active) => set({ active })}
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <QrPicture code={qrCode} name={table.tableLabel} className="h-32 w-32" />
            <div className="flex flex-[1_1_10rem] flex-col gap-2">
              <button
                type="button"
                disabled={!qrCode}
                onClick={onDownload}
                className="ui-button"
              >
                <Download aria-hidden className="h-5 w-5" />
                {words.download}
              </button>
              <a href={menuUrl} target="_blank" rel="noreferrer" className="ui-button">
                <ExternalLink aria-hidden className="h-5 w-5" />
                {words.openMenu}
              </a>
            </div>
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer content-center font-semibold">
              {words.more}
            </summary>
            <div className="space-y-5 pt-2">
              {others.length > 0 && (
                <SwapNames table={table} others={others} onSwapped={onSwapped} />
              )}
              <button type="button" onClick={onNewQr} className="ui-button w-full">
                {words.newQr}
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  className="ui-button w-full text-(--danger-text)!"
                >
                  {t.delete}
                </button>
              )}
            </div>
          </details>
        </>
      )}
    </FormSheet>
  );
}

function SwapNames({
  table,
  others,
  onSwapped,
}: {
  table: TableDTO;
  others: TableDTO[];
  onSwapped: (tables: TableDTO[], text: string, ok: boolean) => void;
}) {
  const words = useAdmin().t.tables;
  const send = useSend();
  const [otherId, setOtherId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function swap() {
    const other = others.find((item) => item.id === otherId);
    if (!other) return;
    setBusy(true);
    setError(null);
    const rename = (id: string, tableLabel: string) =>
      send<{ table: TableDTO }>("PATCH", `/api/admin/tables/${id}`, { tableLabel });
    const [mine, theirs] = await Promise.all([
      rename(table.id, other.tableLabel),
      rename(other.id, table.tableLabel),
    ]);
    setBusy(false);
    const changed = [mine, theirs].flatMap((result) => (result.data ? [result.data.table] : []));
    if (changed.length === 0) return setError(mine.error ?? null);
    const ok = changed.length === 2;
    onSwapped(
      changed,
      ok ? words.swapped(table.tableLabel, other.tableLabel) : words.swapHalf,
      ok,
    );
  }

  return (
    <div>
      <Field label={words.swap} hint={words.swapHint}>
        <select
          value={otherId}
          onChange={(event) => setOtherId(event.target.value)}
          className="ui-input"
        >
          <option value="">{words.swapPick}</option>
          {others.map((item) => (
            <option key={item.id} value={item.id}>
              {item.tableLabel}
            </option>
          ))}
        </select>
      </Field>
      {error && (
        <Notice tone="danger" className="mt-2">
          {error}
        </Notice>
      )}
      <BusyButton
        busy={busy || !otherId}
        spinning={busy}
        onClick={swap}
        className="mt-2 w-full"
      >
        {words.swapDo}
      </BusyButton>
    </div>
  );
}

/** Always on white, since scanners need the contrast in dark mode too. */
export function QrPicture({
  code,
  name,
  className,
}: {
  /** Undefined while it is being made, empty when that failed. */
  code: string | undefined;
  name: string;
  className?: string;
}) {
  const words = useAdmin().t.tables;
  if (code) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={code} alt={words.qrFor(name)} className={`rounded-[10px] bg-white ${className}`} />
    );
  }
  return (
    <span
      className={`type-small grid place-items-center rounded-[10px] bg-(--surface-low) p-2 text-center ${className}`}
    >
      {code === "" ? words.qrFailed : words.qrLoading}
    </span>
  );
}
