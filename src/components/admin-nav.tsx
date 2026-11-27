"use client";

import {
  BarChart3,
  Bell,
  ChefHat,
  LogOut,
  QrCode,
  ShieldAlert,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "./logout-button";

export function AdminNav({
  restaurantName,
  restaurantSlug,
  accentColor,
  logoUrl,
  subscriptionStatus,
  userName,
  supportSession,
}: {
  restaurantName: string;
  restaurantSlug: string;
  accentColor: string;
  logoUrl?: string | null;
  subscriptionStatus: string;
  userName: string;
  supportSession?: { impersonatorName: string };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [exitingSupport, setExitingSupport] = useState(false);

  const navItems = [
    { href: "/admin", label: "Overview & Staff", icon: Store },
    { href: "/admin/menu", label: "Menu Builder", icon: UtensilsCrossed },
    { href: "/admin/tables", label: "Tables & QR", icon: QrCode },
    { href: "/admin/sales", label: "Sales & Z-Report", icon: BarChart3 },
  ];

  const isActiveStatus = subscriptionStatus === "ACTIVE";

  async function exitSupportView() {
    if (exitingSupport) return;
    setExitingSupport(true);
    try {
      const res = await fetch("/api/auth/exit-support-view", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        router.push(data.redirectTo || "/super-admin");
        router.refresh();
      }
    } finally {
      setExitingSupport(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md print:hidden">
      {supportSession && (
        <div className="border-b border-amber-300 bg-amber-50 px-6 py-2">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-medium text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Audited Support View Active — Viewing{" "}
                <strong>{restaurantName}</strong> as{" "}
                <strong>{supportSession.impersonatorName}</strong>
              </span>
            </div>
            <button
              type="button"
              disabled={exitingSupport}
              onClick={exitSupportView}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1 text-[11px] font-medium text-white transition hover:bg-amber-950 disabled:opacity-50"
            >
              <LogOut className="h-3 w-3" />
              {exitingSupport ? "Exiting..." : "Exit Support View"}
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white p-0.5 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={`${restaurantName} logo`}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: accentColor }}
            >
              <Store className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-normal tracking-[-0.015em] text-zinc-900">
                {restaurantName}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isActiveStatus
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActiveStatus ? "bg-emerald-600" : "bg-amber-600"
                  }`}
                />
                {isActiveStatus ? "Active" : subscriptionStatus}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              <span className="font-mono">{restaurantSlug}</span> · {userName}
            </p>
          </div>
        </div>

        <nav
          aria-label="Owner dashboard sections"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-[#F4F1EC] p-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40 ${
                  active
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/staff"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#C2410C]"
          >
            <Bell className="h-3.5 w-3.5" />
            Waiter
          </Link>
          <Link
            href="/kitchen"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-800"
          >
            <ChefHat className="h-3.5 w-3.5 text-orange-400" />
            KDS
          </Link>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
