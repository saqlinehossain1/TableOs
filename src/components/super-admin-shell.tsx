"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { AdminContext, useAdminState } from "@/components/admin-shell";
import { LogoutButton } from "@/components/logout-button";
import { Sheet } from "@/components/ui/app-kit";
import { LangAndTheme } from "@/components/ui/staff-header";
import { ACCOUNT_COPY } from "@/lib/account-copy";
import { SUPER_COPY } from "@/lib/super-copy";

/** The list of restaurants is the one main page, so the menu holds the rest. */
export function SuperAdminShell({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  const { admin, prefs, stack } = useAdminState();
  const { lang, common } = admin;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <AdminContext.Provider value={admin}>
      <div lang={lang} className="app-screen">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-3 lg:px-8">
          <Link
            href="/super-admin"
            className="inline-flex min-h-11 items-center font-semibold"
          >
            TableOS
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={common.menu}
            title={common.menu}
            className="ui-button is-icon"
          >
            <Menu aria-hidden className="h-5 w-5" />
          </button>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 lg:px-8">{children}</main>
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">{stack}</div>

        {open && (
          <Sheet
            title={common.menu}
            closeLabel={common.close}
            onClose={() => setOpen(false)}
          >
            <p>{name}</p>
            <p className="type-small text-(--text-muted)">{SUPER_COPY[lang].role}</p>
            <LangAndTheme prefs={prefs} />
            <Link
              href="/super-admin/account"
              onClick={() => setOpen(false)}
              className="ui-button mt-5 w-full"
            >
              {ACCOUNT_COPY[lang].open}
            </Link>
            <LogoutButton
              baseClassName="ui-button mt-3 w-full"
              label={common.signOut}
              busyLabel={common.signingOut}
              failedLabel={common.signOutFailed}
            />
          </Sheet>
        )}
      </div>
    </AdminContext.Provider>
  );
}
