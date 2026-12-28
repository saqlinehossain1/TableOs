"use client";

import { type LucideIcon, X } from "lucide-react";
import Link from "next/link";
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Notice } from "@/components/ui/app-kit";
import { playAlertChime } from "@/lib/sound-alerts";
import { type StaffCopy, staffError } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

type StaffLink = "ok" | "offline" | "signedOut";
export type StaffMessage = { ok: boolean; text: string };

type BoardOptions<Board> = {
  url: string;
  everyMs: number;
  chime: "waiter" | "kitchen";
  sound: boolean;
  common: StaffCopy;
  /** What should sound the alert. A new id does, a missing one does not. */
  alertIds: (board: Board) => string[];
  onUpdate?: (previous: Board, next: Board) => void;
};

/** Keeps a staff screen up to date and runs its actions, for waiter and kitchen. */
export function useStaffBoard<Board extends { serverTime: string }>(
  initialBoard: Board,
  options: BoardOptions<Board>,
) {
  const { url, everyMs, common } = options;
  const [board, setBoard] = useState(initialBoard);
  const [nowMs, setNowMs] = useState(() => Date.parse(initialBoard.serverTime));
  const [link, setLink] = useState<StaffLink>("ok");
  /** One entry per item in progress, so the rest of the screen stays usable. */
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<StaffMessage | null>(null);

  const latest = useRef(options);
  const current = useRef(initialBoard);
  const latestRequest = useRef(0);
  const failures = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    latest.current = options;
  });

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (request !== latestRequest.current) return;
      if (res.status === 401 || res.status === 403) {
        setLink("signedOut");
        return;
      }
      if (!res.ok) throw new Error("Board unavailable");
      const next: Board = await res.json();
      if (request !== latestRequest.current) return;

      const { alertIds, onUpdate, sound, chime } = latest.current;
      const previous = current.current;
      const known = new Set(alertIds(previous));
      current.current = next;
      failures.current = 0;
      setBoard(next);
      setNowMs(Date.parse(next.serverTime));
      setLink("ok");
      onUpdate?.(previous, next);
      if (sound && alertIds(next).some((id) => !known.has(id))) {
        playAlertChime(chime);
      }
    } catch {
      if (request !== latestRequest.current) return;
      // One missed check is normal on restaurant Wi-Fi; two in a row is not.
      failures.current += 1;
      if (failures.current > 1) setLink("offline");
    }
  }, [url]);

  useEffect(() => {
    const poll = setInterval(() => void refresh(), everyMs);
    const clock = setInterval(() => setNowMs((ms) => ms + 20_000), 20_000);
    // A phone coming out of a pocket should not wait for the next check.
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, everyMs]);

  useEffect(() => {
    if (!message?.ok) return;
    const timer = setTimeout(() => setMessage(null), 4_000);
    return () => clearTimeout(timer);
  }, [message]);

  /** Sends one change. Resolves to whether it worked, after the list is fresh. */
  async function run(
    id: string,
    step: string,
    actionUrl: string,
    init: { method: string; body?: object },
    done: string,
  ): Promise<boolean> {
    setBusy((all) => ({ ...all, [id]: step }));
    setMessage(null);
    try {
      const res = await fetch(actionUrl, {
        method: init.method,
        headers: { "Content-Type": "application/json" },
        body: init.body && JSON.stringify(init.body),
      });
      if (res.status === 401) setLink("signedOut");
      setMessage({
        ok: res.ok,
        text: res.ok ? done : staffError(res.status, common),
      });
      if (res.ok || res.status === 404 || res.status === 409) await refresh();
      return res.ok;
    } catch {
      setMessage({ ok: false, text: common.networkFailed });
      return false;
    } finally {
      setBusy((all) =>
        Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)),
      );
      // The button that was pressed may be gone; keep keyboard users in place.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) {
          titleRef.current?.focus({ preventScroll: true });
        }
      });
    }
  }

  return {
    board,
    nowMs,
    link,
    refresh,
    message,
    clearMessage: () => setMessage(null),
    run,
    isBusy: (id: string, step?: string) =>
      step ? busy[id] === step : id in busy,
    titleRef,
  };
}

/** Puts the amount of open work in the browser tab. */
export function useTabTitle(count: number, label: string, nowMs: number) {
  useEffect(() => {
    document.title = `${count > 0 ? `(${count}) ` : ""}${label}`;
    // nowMs: the page's own title can arrive late and replace this one.
  }, [count, label, nowMs]);
}

export function StaffTitle({
  titleRef,
  children,
}: {
  titleRef: RefObject<HTMLHeadingElement | null>;
  children: string;
}) {
  return (
    <h1
      ref={titleRef}
      tabIndex={-1}
      aria-live="polite"
      className="type-title outline-none!"
    >
      {children}
    </h1>
  );
}

export function StaffLinkNotice({
  link,
  common,
  onRetry,
}: {
  link: StaffLink;
  common: StaffCopy;
  onRetry: () => void;
}) {
  if (link === "ok") return null;
  return (
    <Notice tone="danger" className="mb-5">
      <p>{link === "offline" ? common.offline : common.signedOut}</p>
      {link === "offline" ? (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 font-semibold underline underline-offset-4"
        >
          {common.retry}
        </button>
      ) : (
        <Link
          href="/staff-login"
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          {common.signIn}
        </Link>
      )}
    </Notice>
  );
}

/** Result of the last action, above the phone tabs where thumbs already are. */
export function StaffToast({
  message,
  onDismiss,
  dismissLabel,
}: {
  message: StaffMessage | null;
  onDismiss: () => void;
  dismissLabel: string;
}) {
  if (!message) return null;
  return (
    <div className="pointer-events-auto mx-auto max-w-xl px-4 pb-3 lg:pb-6">
      <Notice
        tone={message.ok ? "ok" : "danger"}
        className="items-center! border border-(--border-control) py-1.5! shadow-lg *:first:mt-0!"
      >
        <div className="flex items-center justify-between gap-2">
          <p>{message.text}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={dismissLabel}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </Notice>
    </div>
  );
}

/** The toast and the phone tabs of a staff screen. */
export function StaffFooter<Id extends string>({
  message,
  onDismiss,
  common,
  label,
  tabs,
  active,
  onTab,
}: {
  message: StaffMessage | null;
  onDismiss: () => void;
  common: StaffCopy;
  label: string;
  tabs: { id: Id; label: string; icon: LucideIcon; count?: number }[];
  active: Id;
  onTab: (id: Id) => void;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
      <StaffToast
        message={message}
        onDismiss={onDismiss}
        dismissLabel={common.dismiss}
      />
      <nav
        aria-label={label}
        className="pointer-events-auto border-t border-(--border-subtle) bg-(--surface) pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-3xl">
          {tabs.map(({ id, label: text, icon: Icon, count = 0 }) => (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => {
                  onTab(id);
                  window.scrollTo(0, 0);
                }}
                aria-current={active === id ? "page" : undefined}
                className={cn(
                  "type-small relative flex h-16 w-full flex-col items-center justify-center gap-0.5 border-t-2 focus-visible:outline-offset-[-4px]!",
                  active === id
                    ? "border-(--accent-text) font-semibold text-(--accent-text)"
                    : "border-transparent text-(--text-muted)",
                )}
              >
                <Icon aria-hidden className="h-5 w-5" />
                {text}
                {count > 0 && (
                  <span className="absolute left-1/2 top-1 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-(--accent-contrast) px-1 leading-none text-(--photo-ink) tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
