"use client";

import {
  BarChart3,
  Bell,
  ChefHat,
  Languages,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  MessageSquare,
  Settings,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Notice, Sheet } from "@/components/ui/app-kit";
import { type StaffMessage, StaffToast } from "@/components/ui/staff-board";
import { useStaffPrefs } from "@/components/ui/staff-header";
import { BusyButton } from "@/components/ui/staff-parts";
import { ADMIN_COPY, type AdminCopy, formatWhen } from "@/lib/admin-copy";
import { readableInk } from "@/lib/money";
import { formatDay, PLAN_COPY } from "@/lib/plan-copy";
import type { PlanId } from "@/lib/plans";
import { STAFF_COPY, type StaffCopy, type StaffLang } from "@/lib/staff-copy";
import { cn } from "@/lib/utils";

type Admin = {
  lang: StaffLang;
  t: AdminCopy;
  common: StaffCopy;
  /** Shows the result of an action. Inside a sheet, show errors there instead. */
  say: (text: string, ok?: boolean) => void;
  /** Local date and time. Empty until the browser's time zone is known. */
  when: (iso: string) => string;
  /** Some things only the owner may change. The server checks it as well. */
  myRole: string;
  /** Place for ActionBar, under the message and above the phone tabs. */
  barSlot: HTMLElement | null;
};

export const AdminContext = createContext<Admin | null>(null);

export function useAdmin(): Admin {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin needs AdminShell above it");
  return value;
}

type NavKey = Exclude<keyof AdminCopy["nav"], "label" | "more">;

const PAGES: { key: NavKey; href: string; icon: LucideIcon }[] = [
  { key: "overview", href: "/admin", icon: LayoutDashboard },
  { key: "menu", href: "/admin/menu", icon: UtensilsCrossed },
  { key: "tables", href: "/admin/tables", icon: Store },
  { key: "sales", href: "/admin/sales", icon: BarChart3 },
  { key: "staff", href: "/admin/staff", icon: Users },
  { key: "reviews", href: "/admin/reviews", icon: MessageSquare },
  { key: "settings", href: "/admin/settings", icon: Settings },
];
const PHONE_TABS = 4;

/** Language, message and action bar that AdminContext gives to a screen. */
export function useAdminState(myRole = "OWNER") {
  const pathname = usePathname();
  const prefs = useStaffPrefs("waiter");
  const { lang } = prefs;
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState<StaffMessage | null>(null);
  const [barSlot, setBarSlot] = useState<HTMLElement | null>(null);

  useEffect(() => setReady(true), []);
  useEffect(() => setMessage(null), [pathname]);
  useEffect(() => {
    if (!message?.ok) return;
    const timer = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const say = useCallback(
    (text: string, ok = true) => setMessage({ ok, text }),
    [],
  );
  const admin = useMemo<Admin>(
    () => ({
      lang,
      t: ADMIN_COPY[lang],
      common: STAFF_COPY[lang],
      say,
      when: (iso) => (ready ? formatWhen(iso, lang) : "\u00a0"),
      myRole,
      barSlot,
    }),
    [lang, ready, say, myRole, barSlot],
  );
  const stack = (
    <>
      <StaffToast
        message={message}
        onDismiss={() => setMessage(null)}
        dismissLabel={STAFF_COPY[lang].dismiss}
      />
      <div ref={setBarSlot} />
    </>
  );
  return { admin, prefs, stack };
}

export function AdminShell({
  restaurant,
  user,
  supportSession,
  planNotice,
  children,
}: {
  restaurant: { name: string; accentColor: string; logoUrl?: string | null };
  user: { name: string; role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN" };
  supportSession?: { impersonatorName: string };
  planNotice?: PlanNoticeInfo;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { admin, prefs, stack } = useAdminState(user.role);
  const { lang, t, common } = admin;
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMoreOpen(false), [pathname]);

  const current = PAGES.find((page) => page.href === pathname)?.key;
  const pageLink = (page: (typeof PAGES)[number], onClick?: () => void) => (
    <Link
      key={page.key}
      href={page.href}
      onClick={onClick}
      aria-current={current === page.key ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-[10px] px-3",
        current === page.key
          ? "bg-(--surface-container) font-semibold text-(--accent-text)"
          : "hover:bg-(--surface-low)",
      )}
    >
      <page.icon aria-hidden className="h-5 w-5 shrink-0" />
      {t.nav[page.key]}
    </Link>
  );
  const screenLinks = (
    <>
      <Link
        href="/staff"
        className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 hover:bg-(--surface-low)"
      >
        <Bell aria-hidden className="h-5 w-5 shrink-0" />
        {common.waiterScreen}
      </Link>
      <Link
        href="/kitchen"
        className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 hover:bg-(--surface-low)"
      >
        <ChefHat aria-hidden className="h-5 w-5 shrink-0" />
        {common.kitchenScreen}
      </Link>
    </>
  );
  const account = (
    <div>
      <p className="px-3 leading-snug">{user.name}</p>
      <p className="type-small px-3 text-(--text-muted)">
        {common.roles[user.role]}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={prefs.switchLang}
          lang={lang === "en" ? "bn" : "en"}
          className="ui-button flex-1 px-3!"
        >
          <Languages aria-hidden className="h-5 w-5" />
          {common.otherLang}
        </button>
        <ThemeToggle className="h-12 w-12 shrink-0 border-(--border-control)" />
      </div>
      <LogoutButton
        baseClassName="ui-button mt-2 w-full"
        label={common.signOut}
        busyLabel={common.signingOut}
        failedLabel={common.signOutFailed}
      />
    </div>
  );
  const brand = (
    <>
      {restaurant.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={restaurant.logoUrl}
          alt=""
          className="h-10 w-10 shrink-0 rounded-[10px] object-contain"
        />
      )}
      <p className="min-w-0 font-semibold leading-tight">{restaurant.name}</p>
    </>
  );

  return (
    <AdminContext.Provider value={admin}>
      <div
        lang={lang}
        className="app-screen lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] print:block!"
        style={
          {
            "--brand": restaurant.accentColor,
            "--brand-ink": readableInk(restaurant.accentColor),
          } as CSSProperties
        }
      >
        <aside className="sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto border-r border-(--border-subtle) bg-(--surface) px-3 py-4 lg:flex print:hidden!">
          <div className="flex items-center gap-3 px-3 pb-3">{brand}</div>
          <nav aria-label={t.nav.label} className="space-y-1">
            {PAGES.map((page) => pageLink(page))}
          </nav>
          <div className="mt-2 border-t border-(--border-subtle) pt-2">
            {screenLinks}
          </div>
          <div className="mt-auto pt-4">{account}</div>
        </aside>

        <div className="min-w-0">
          <header className="flex items-center gap-3 px-4 pt-3 lg:hidden print:hidden">
            {brand}
          </header>
          <main className="mx-auto max-w-6xl px-4 pb-36 pt-4 lg:px-8 lg:pb-16 lg:pt-8 print:p-0!">
            {supportSession && (
              <SupportNotice name={supportSession.impersonatorName} />
            )}
            {planNotice && pathname !== "/admin/plan" && (
              <PlanNotice {...planNotice} />
            )}
            {children}
          </main>
        </div>

        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 lg:left-62 print:hidden">
          {stack}
          <nav
            aria-label={t.nav.label}
            className="pointer-events-auto border-t border-(--border-subtle) bg-(--surface) pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <ul className="mx-auto flex max-w-3xl">
              {PAGES.slice(0, PHONE_TABS).map((page) => (
                <li key={page.key} className="min-w-0 flex-1">
                  <Link
                    href={page.href}
                    aria-current={current === page.key ? "page" : undefined}
                    className={tabClass(current === page.key)}
                  >
                    <page.icon aria-hidden className="h-5 w-5" />
                    {t.nav[page.key]}
                  </Link>
                </li>
              ))}
              <li className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  className={tabClass(
                    PAGES.slice(PHONE_TABS).some((page) => page.key === current),
                  )}
                >
                  <Menu aria-hidden className="h-5 w-5" />
                  {t.nav.more}
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {moreOpen && (
          <Sheet
            title={t.nav.more}
            closeLabel={common.close}
            onClose={() => setMoreOpen(false)}
          >
            <nav aria-label={t.nav.more} className="-mx-3 space-y-1">
              {PAGES.slice(PHONE_TABS).map((page) =>
                pageLink(page, () => setMoreOpen(false)),
              )}
              <div className="mx-3 border-t border-(--border-subtle)" />
              {screenLinks}
            </nav>
            <div className="mt-3 border-t border-(--border-subtle) pt-4 *:*:px-0">
              {account}
            </div>
          </Sheet>
        )}
      </div>
    </AdminContext.Provider>
  );
}

/**
 * Buttons that stay in reach while the page scrolls. They sit in the same stack
 * as the message, so neither can cover the other.
 */
export function ActionBar({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { barSlot } = useAdmin();
  return (
    <>
      <div aria-hidden className="h-32 print:hidden" />
      {barSlot &&
        createPortal(
          <div className="px-4 pb-3 lg:px-8 lg:pb-4">
            <div
              className={cn(
                "pointer-events-auto mx-auto flex flex-wrap gap-3 rounded-[14px] border border-(--border-control) bg-(--surface) p-3 shadow-lg",
                className,
              )}
            >
              {children}
            </div>
          </div>,
          barSlot,
        )}
    </>
  );
}

function tabClass(active: boolean) {
  return cn(
    "type-small flex h-16 w-full flex-col items-center justify-center gap-0.5 border-t-2 focus-visible:outline-offset-[-4px]!",
    active
      ? "border-(--accent-text) font-semibold text-(--accent-text)"
      : "border-transparent text-(--text-muted)",
  );
}

export type PlanNoticeInfo = {
  plan: PlanId;
  daysLeft: number;
  /** When the menu closes, after the extra days. */
  stopsAt: string;
  checking: boolean;
};

/** Shown in the last week of a plan and in the extra days after it. */
function PlanNotice({ plan, daysLeft, stopsAt, checking }: PlanNoticeInfo) {
  const { lang } = useAdmin();
  const t = PLAN_COPY[lang];
  return (
    <Notice
      tone={daysLeft > 0 ? "info" : "warn"}
      className="mb-5 print:hidden"
    >
      <p>
        {daysLeft > 0
          ? t.soon(t.names[plan], daysLeft)
          : t.ended(t.names[plan], formatDay(stopsAt, lang))}{" "}
        {checking && t.checkingShort}
      </p>
      {!checking && (
        <Link href="/admin/plan" className="ui-button mt-2">
          {t.pay}
        </Link>
      )}
    </Notice>
  );
}

function SupportNotice({ name }: { name: string }) {
  const { t, common, say } = useAdmin();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function leave() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/exit-support-view", { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      router.push(data.redirectTo || "/super-admin");
      router.refresh();
    } catch {
      say(common.failed, false);
      setBusy(false);
    }
  }

  return (
    <Notice tone="warn" className="mb-5 print:hidden">
      <p>{t.support(name)}</p>
      <BusyButton busy={busy} onClick={leave} className="mt-2">
        {t.supportExit}
      </BusyButton>
    </Notice>
  );
}
