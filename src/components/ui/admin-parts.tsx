"use client";

import { type ReactNode, useId, useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { Notice, Sheet } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import type { AdminCopy } from "@/lib/admin-copy";
import type { StaffCopy } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

export type SendResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

/** Plain words for a failed admin request. `special` names cases only one form has. */
export function adminError(
  status: number,
  t: AdminCopy,
  common: StaffCopy,
  special?: Record<number, string>,
): string {
  if (special?.[status]) return special[status];
  if (status === 0) return common.networkFailed;
  if (status === 400) return t.error.invalid;
  if (status === 401) return t.error.signedOut;
  if (status === 403) return common.notAllowed;
  if (status === 404) return t.error.gone;
  return common.failed;
}

/** One request to the admin API that always ends in data or a readable error. */
export function useSend() {
  const { t, common } = useAdmin();
  return async function send<T>(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    url: string,
    body?: unknown,
    special?: Record<number, string>,
  ): Promise<SendResult<T>> {
    let status = 0;
    try {
      const res = await fetch(url, {
        method,
        cache: "no-store",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      status = res.status;
      if (res.ok) return { data: (await res.json()) as T };
    } catch {
      // status 0 means the request never reached the server.
      if (status >= 200 && status < 300) status = 500;
    }
    return { error: adminError(status, t, common, special) };
  };
}

export function PageTitle({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 print:hidden">
      <div className="min-w-0">
        <h1 className="type-title">{title}</h1>
        {note && <p className="text-(--text-muted)">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  note,
  action,
  className,
  children,
}: {
  title: string;
  note?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "min-w-0 rounded-[14px] border border-(--border-subtle) bg-(--surface) p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="font-semibold leading-snug">
            {title}
          </h2>
          {note && <p className="type-small text-(--text-muted)">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A row of numbers in one panel. The first is the one to read. */
export function Figures({
  items,
  className,
}: {
  items: { label: string; value: string; note?: ReactNode }[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-px overflow-hidden rounded-[14px] border border-(--border-subtle) bg-(--border-subtle)",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 bg-(--surface) px-4 py-2 sm:block sm:p-5"
        >
          <dt className="min-w-0 leading-snug sm:text-(length:--type-small) sm:text-(--text-muted)">
            {item.label}
          </dt>
          <dd className="ml-auto min-w-0 text-right sm:text-left">
            <p className="text-(length:--type-title) font-semibold leading-tight tabular-nums wrap-anywhere">
              {item.value}
            </p>
            {item.note && (
              <div className="type-small text-(--text-muted)">{item.note}</div>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Bars with their value written beside them, so nothing depends on hovering. */
export function BarRows({
  rows,
  className,
}: {
  rows: { key: string; label: string; value: number; text: string; note?: string }[];
  className?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className={cn("mt-2 space-y-3", className)}>
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-baseline justify-between gap-4 leading-snug">
            <span className="min-w-0">{row.label}</span>
            <span className="shrink-0 text-right tabular-nums">
              {row.note && (
                <span className="type-small mr-2 text-(--text-muted)">
                  {row.note}
                </span>
              )}
              {row.text}
            </span>
          </div>
          <div aria-hidden className="mt-1 h-2 rounded-r bg-(--surface-low)">
            {row.value > 0 && (
              <div
                style={{ width: `${Math.max(1, (row.value / max) * 100)}%` }}
                className="h-full rounded-r bg-(--accent-text) print:border-y-4 print:border-(--accent-text)"
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && (
        <span className="type-small mt-1 block text-(--text-muted)">{hint}</span>
      )}
    </label>
  );
}

export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span className="min-w-0">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="ui-switch"
      />
    </label>
  );
}

/**
 * A form in a sheet. onSubmit returns an error to show, or null when it worked.
 * Closing with unsaved changes asks first, since one stray tap would lose them.
 */
export function FormSheet({
  title,
  submitLabel,
  dirty,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  submitLabel: string;
  dirty: boolean;
  onSubmit: () => Promise<string | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t, common } = useAdmin();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  return (
    <Sheet
      title={title}
      closeLabel={common.close}
      onClose={() => {
        if (busy) return;
        if (dirty) setLeaving(true);
        else onClose();
      }}
      footer={
        leaving && dirty ? (
          <div role="alert">
            <p>{t.unsaved}</p>
            <div className="mt-3 flex flex-wrap gap-2 *:flex-1">
              <button type="button" onClick={onClose} className="ui-button">
                {t.discard}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setLeaving(false)}
                className="ui-button is-primary"
              >
                {t.keepEditing}
              </button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <Notice tone="danger" className="mb-3">
                {error}
              </Notice>
            )}
            <button
              type="submit"
              form={id}
              disabled={busy}
              className="ui-button is-primary w-full"
            >
              {busy && <ButtonSpinner />}
              {submitLabel}
            </button>
          </>
        )
      }
    >
      <form
        id={id}
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          setBusy(true);
          setError(null);
          const failed = await onSubmit();
          setBusy(false);
          setError(failed);
        }}
      >
        {children}
      </form>
    </Sheet>
  );
}

/** Asks before something that is hard to undo. */
export function ConfirmSheet({
  title,
  yes,
  danger = true,
  onYes,
  onClose,
  other,
  children,
}: {
  title: string;
  yes: string;
  danger?: boolean;
  onYes: () => Promise<string | null>;
  onClose: () => void;
  other?: { label: string; onClick: () => Promise<string | null> };
  children: ReactNode;
}) {
  const { common } = useAdmin();
  const [busy, setBusy] = useState<"yes" | "other" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(which: "yes" | "other", action: () => Promise<string | null>) {
    setBusy(which);
    setError(null);
    const failed = await action();
    setBusy(null);
    setError(failed);
  }

  return (
    <Sheet
      title={title}
      closeLabel={common.close}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <div className="space-y-2">
          {error && <Notice tone="danger">{error}</Notice>}
          {other && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => act("other", other.onClick)}
              className="ui-button is-primary w-full"
            >
              {busy === "other" && <ButtonSpinner />}
              {other.label}
            </button>
          )}
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => act("yes", onYes)}
            className={cn("ui-button w-full", danger ? "is-danger" : "is-primary")}
          >
            {busy === "yes" && <ButtonSpinner />}
            {yes}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={onClose}
            className="ui-button w-full"
          >
            {common.cancel}
          </button>
        </div>
      }
    >
      <div className="space-y-3">{children}</div>
    </Sheet>
  );
}
