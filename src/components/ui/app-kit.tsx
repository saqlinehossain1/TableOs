"use client";

import { AlertTriangle, CheckCircle2, Info, Minus, Plus, X } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** A panel from the bottom on phones and a centred dialog on wider screens. */
export function Sheet({
  title,
  closeLabel,
  onClose,
  children,
  footer,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // Layout effect: the dialog must close while still in the page to hand focus back.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="ui-sheet"
      onKeyDown={(event) => {
        // Handled here because browsers may close on a second Escape without asking.
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
      onCancel={(event) => {
        // A file picker inside the sheet sends cancel too.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        // Closed by the phone's back gesture: let the owner of the sheet decide.
        if (!ref.current || ref.current.open) return;
        ref.current.showModal();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
        <h2 className="min-w-0 pt-2 font-semibold leading-snug">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="ui-button is-icon"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </div>
      <div className="ui-sheet-body">{children}</div>
      {footer && <div className="ui-sheet-foot">{footer}</div>}
    </dialog>
  );
}

const NOTICE_ICONS = { ok: CheckCircle2, info: Info, warn: AlertTriangle, danger: AlertTriangle };

export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: keyof typeof NOTICE_ICONS;
  children: ReactNode;
  className?: string;
}) {
  const Icon = NOTICE_ICONS[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "ui-notice",
        tone === "warn" && "is-warn",
        tone === "danger" && "is-danger",
        className,
      )}
    >
      <Icon aria-hidden className="h-5 w-5" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Choices<Id extends string>({
  label,
  options,
  value,
  onChange,
  showLabel = false,
  disabled,
  className,
}: {
  label: string;
  options: { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
  showLabel?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={className}>
      {showLabel && (
        <span aria-hidden className="mb-1 block font-semibold">
          {label}
        </span>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className="ui-choice"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Stepper({
  value,
  min = 0,
  max,
  onChange,
  label,
  decreaseLabel,
  increaseLabel,
  decreaseIcon,
}: {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  decreaseIcon?: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center">
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        aria-label={decreaseLabel}
        className="ui-button is-icon"
      >
        {decreaseIcon ?? <Minus aria-hidden className="h-4 w-4" />}
      </button>
      <span
        aria-live="polite"
        className="min-w-9 text-center font-semibold tabular-nums"
      >
        {value}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={increaseLabel}
        className="ui-button is-icon"
      >
        <Plus aria-hidden className="h-4 w-4" />
      </button>
    </div>
  );
}
