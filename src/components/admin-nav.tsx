"use client";

import {
  BarChart3,
  Bell,
  ChefHat,
  Crown,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  QrCode,
  Settings,
  ShieldAlert,
  Store,
  UserCog,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "./logout-button";
import { ThemeToggle } from "./theme-toggle";

const ROLE_META: Record<
  "OWNER" | "MANAGER" | "WAITER" | "KITCHEN",
  { label: string; icon: typeof Crown }
> = {
  OWNER: { label: "Owner", icon: Crown },
  MANAGER: { label: "Manager", icon: UserCog },
  WAITER: { label: "Waiter", icon: Bell },
  KITCHEN: { label: "Kitchen", icon: ChefHat },
};

export function AdminNav({
  restaurantName,
  restaurantSlug,
  accentColor,
  logoUrl,
  subscriptionStatus,
  userName,
  userRole = "OWNER",
  supportSession,
}: {
  restaurantName: string;
  restaurantSlug: string;
  accentColor: string;
  logoUrl?: string | null;
  subscriptionStatus: string;
  userName: string;
  userRole?: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  supportSession?: { impersonatorName: string };
}) {
  const roleInfo = ROLE_META[userRole] ?? ROLE_META.OWNER;
  const RoleIcon = roleInfo.icon;
  const pathname = usePathname();
  const router = useRouter();
  const [exitingSupport, setExitingSupport] = useState(false);

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/staff", label: "Staff & PINs", icon: Users },
    { href: "/admin/menu", label: "Menu Builder", icon: UtensilsCrossed },
    { href: "/admin/tables", label: "Tables & QR", icon: QrCode },
    { href: "/admin/sales", label: "Sales & Z-Report", icon: BarChart3 },
    {
      href: "/admin/reviews",
      label: "Reviews & Feedback",
      icon: MessageSquareHeart,
    },
    { href: "/admin/settings", label: "Restaurant Settings", icon: Settings },
  ];

  const quickPortalItems = [
    { href: "/staff", label: "Waiter Portal", icon: Bell },
    { href: "/kitchen", label: "Kitchen KDS", icon: ChefHat },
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
    <>
      {/* Persistent Top Bar (Brand + Theme + Logout) */}
      <header className="sticky top-0 z-30 border-b border-[#E1DED4] bg-[#F6F5F1]/90 backdrop-blur-sm print:hidden">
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

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5 md:pl-28">
          <div className="flex min-w-0 items-center gap-3">
            {logoUrl ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E1DED4] bg-[#FBFAF7] p-0.5 shadow-xs">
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
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-xl font-semibold tracking-[-0.02em] text-[#1C211E]">
                  {restaurantName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isActiveStatus
                      ? "bg-[#E3EAE4] text-[#2F5D46]"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isActiveStatus ? accentColor : "#d97706",
                    }}
                  />
                  {isActiveStatus ? "Active" : subscriptionStatus}
                </span>
              </div>
              <p className="truncate text-xs text-[#5F665E]">
                Restaurant code:{" "}
                <span className="font-mono font-medium">{restaurantSlug}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-1.5 sm:flex">
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#F6F5F1]"
                style={{ backgroundColor: accentColor }}
              >
                <RoleIcon className="h-3.5 w-3.5" />
              </div>
              <div className="leading-tight">
                <p className="max-w-[130px] truncate text-xs font-semibold text-[#1C211E]">
                  {userName}
                </p>
                <p className="text-[10px] font-medium text-[#5F665E]">
                  {roleInfo.label}
                </p>
              </div>
            </div>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Desktop Floating Dock Sidebar: Expands to Full Sidebar on Hover */}
      <aside
        aria-label="Owner dashboard navigation"
        className="group/sidebar fixed left-6 top-1/2 z-40 hidden w-[62px] -translate-y-1/2 flex-col gap-1.5 overflow-hidden rounded-2xl border border-[#E1DED4] bg-[#FBFAF7]/95 p-2 shadow-[0_12px_36px_rgba(28,33,30,0.12)] backdrop-blur-md transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:w-[236px] hover:shadow-[0_18px_48px_rgba(28,33,30,0.18)] md:flex print:hidden motion-reduce:transition-none"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              style={
                active
                  ? { backgroundColor: accentColor, color: "#F6F5F1" }
                  : undefined
              }
              className={`relative flex h-11 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl px-[13px] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D46]/50 motion-reduce:transition-none ${
                active
                  ? "shadow-sm"
                  : "text-[#5F665E] hover:bg-[#EDEBE4] hover:text-[#1C211E]"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="-translate-x-2 whitespace-nowrap text-[13px] font-semibold opacity-0 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/sidebar:translate-x-0 group-hover/sidebar:opacity-100 motion-reduce:transition-none">
                {item.label}
              </span>
            </Link>
          );
        })}

        <div className="my-1 h-px w-full shrink-0 bg-[#E1DED4]" />

        {quickPortalItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className="relative flex h-11 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl px-[13px] text-[#5F665E] transition-all duration-200 hover:bg-[#EDEBE4] hover:text-[#1C211E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D46]/50 motion-reduce:transition-none"
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="-translate-x-2 whitespace-nowrap text-[13px] font-semibold opacity-0 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/sidebar:translate-x-0 group-hover/sidebar:opacity-100 motion-reduce:transition-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </aside>

      {/* Mobile Floating Bottom Dock */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-1 overflow-x-auto rounded-2xl border border-[#E1DED4] bg-[#FBFAF7]/95 p-1.5 shadow-xl backdrop-blur-md md:hidden print:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              style={
                active
                  ? { backgroundColor: accentColor, color: "#F6F5F1" }
                  : undefined
              }
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition active:scale-95 ${
                active ? "shadow-xs" : "text-[#5F665E]"
              }`}
            >
              <Icon className="h-4 w-4" />
            </Link>
          );
        })}
        <Link
          href="/staff"
          aria-label="Waiter Portal"
          title="Waiter Portal"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#5F665E] active:scale-95"
        >
          <Bell className="h-4 w-4" />
        </Link>
        <Link
          href="/kitchen"
          aria-label="Kitchen KDS"
          title="Kitchen KDS"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#5F665E] active:scale-95"
        >
          <ChefHat className="h-4 w-4" />
        </Link>
      </nav>
    </>
  );
}
