"use client";

import {
  Eye,
  EyeOff,
  ImagePlus,
  MessageSquareHeart,
  Pencil,
  Plus,
  QrCode,
  Save,
  Search,
  Star,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BlurFade } from "@/components/motion-primitives";
import { ButtonSpinner } from "@/components/ui/loaders";
import {
  BorderBeamCard,
  MagicCard,
  NumberTicker,
} from "@/components/ui/magic-ui";
import { AdminNav } from "./admin-nav";

export type StaffItem = {
  id: string;
  name: string;
  role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN";
  isActive: boolean;
  hasPin: boolean;
  pin: string | null;
  createdAt: string;
};

export type AdminReviewItem = {
  id: string;
  rating: number;
  comment: string;
  customerName: string | null;
  customerPhone: string | null;
  tableLabel: string;
  createdAt: string;
};

export type AdminRestaurantInfo = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  accentColor: string;
  logoUrl: string | null;
  wifiSsid: string | null;
  wifiPassword: string | null;
  googleReviewUrl: string | null;
  vatPercent: string;
  subscriptionPlan: "TRIAL" | "BASIC" | "PRO";
  subscriptionStatus: string;
  maxTables: number;
};

type RoleFilter = "ALL" | "WAITER" | "KITCHEN" | "MANAGER" | "OWNER";
type StatusFilter = "ALL" | "ACTIVE" | "DISABLED";

const PRESET_ACCENT_COLORS = [
  { hex: "#EA580C", label: "Terracotta Orange" },
  { hex: "#16A34A", label: "Emerald Green" },
  { hex: "#D97706", label: "Amber Gold" },
  { hex: "#4F46E5", label: "Indigo" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarTone(role: StaffItem["role"]): string {
  if (role === "MANAGER" || role === "OWNER") {
    return "bg-[#FFF7ED] text-[#C2410C]";
  }
  if (role === "KITCHEN") {
    return "bg-amber-100 text-amber-800";
  }
  return "bg-indigo-50 text-indigo-700";
}

export function AdminDashboard({
  userName,
  initialRestaurant,
  initialStaff,
  recentReviews = [],
  collectedRevenue = 0,
  paidPaymentsCount = 0,
  supportSession,
}: {
  userName: string;
  initialRestaurant: AdminRestaurantInfo;
  initialStaff: StaffItem[];
  recentReviews?: AdminReviewItem[];
  collectedRevenue?: number;
  paidPaymentsCount?: number;
  supportSession?: { impersonatorName: string };
}) {
  const router = useRouter();
  const [restaurant, setRestaurant] = useState(initialRestaurant);
  const [staff, setStaff] = useState(initialStaff);

  // Add Staff Form
  const [staffName, setStaffName] = useState("");
  const [staffRole, setStaffRole] = useState<"WAITER" | "KITCHEN" | "MANAGER">(
    "WAITER",
  );
  const [staffPin, setStaffPin] = useState("");
  const [staffError, setStaffError] = useState<string | null>(null);
  const [addingStaff, setAddingStaff] = useState(false);

  // Staff Filtering & PIN Reveal / Edit
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [revealedPinIds, setRevealedPinIds] = useState<Record<string, boolean>>(
    {},
  );
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [editingPinValue, setEditingPinValue] = useState("");
  const [updatingPin, setUpdatingPin] = useState(false);

  // Settings Form
  const [restaurantCode, setRestaurantCode] = useState(initialRestaurant.slug);
  const [wifiSsid, setWifiSsid] = useState(initialRestaurant.wifiSsid || "");
  const [wifiPassword, setWifiPassword] = useState(
    initialRestaurant.wifiPassword || "",
  );
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    initialRestaurant.googleReviewUrl || "",
  );
  const [accentColor, setAccentColor] = useState(initialRestaurant.accentColor);
  const [logoUrl, setLogoUrl] = useState(initialRestaurant.logoUrl || "");
  const [vatPercent, setVatPercent] = useState(initialRestaurant.vatPercent);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return staff.filter((member) => {
      if (roleFilter !== "ALL" && member.role !== roleFilter) {
        return false;
      }
      if (statusFilter === "ACTIVE" && !member.isActive) {
        return false;
      }
      if (statusFilter === "DISABLED" && member.isActive) {
        return false;
      }
      if (query && !member.name.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [staff, searchQuery, roleFilter, statusFilter]);

  function toggleRevealPin(id: string) {
    setRevealedPinIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setStaffError(null);
    setAddingStaff(true);

    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: staffName,
          role: staffRole,
          pin: staffPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStaffError(data.error || "Failed to add staff member.");
        return;
      }

      setStaff((prev) => [data.staff, ...prev]);
      setStaffName("");
      setStaffPin("");
    } finally {
      setAddingStaff(false);
    }
  }

  async function handleSaveEditedPin(memberId: string) {
    if (!/^\d{4}$/.test(editingPinValue)) {
      setStaffError("PIN must be exactly 4 digits.");
      return;
    }
    setStaffError(null);
    setUpdatingPin(true);
    try {
      const res = await fetch(`/api/admin/staff/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: editingPinValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStaffError(data.error || "Could not update PIN.");
        return;
      }
      setStaff((prev) =>
        prev.map((item) => (item.id === memberId ? data.staff : item)),
      );
      setRevealedPinIds((prev) => ({ ...prev, [memberId]: true }));
      setEditingPinId(null);
      setEditingPinValue("");
    } finally {
      setUpdatingPin(false);
    }
  }

  async function toggleStaffActive(member: StaffItem) {
    const res = await fetch(`/api/admin/staff/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setStaff((prev) =>
        prev.map((item) => (item.id === member.id ? data.staff : item)),
      );
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    const cleanedSlug = restaurantCode
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    try {
      const res = await fetch("/api/admin/restaurant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: cleanedSlug,
          wifiSsid: wifiSsid || null,
          wifiPassword: wifiPassword || null,
          googleReviewUrl: googleReviewUrl || null,
          accentColor,
          logoUrl: logoUrl || null,
          vatPercent: Number(vatPercent) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsMsg({
          type: "error",
          text: data.error || "Could not update settings.",
        });
        return;
      }
      setRestaurant(data.restaurant);
      setRestaurantCode(data.restaurant.slug);
      setSettingsMsg({
        type: "success",
        text: "Restaurant settings saved.",
      });
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLogoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setSettingsMsg(null);
    const allowedTypes = [
      "image/png",
      "image/svg+xml",
      "image/webp",
      "image/jpeg",
    ];
    if (!allowedTypes.includes(file.type)) {
      setSettingsMsg({
        type: "error",
        text: "Please upload a PNG, SVG, WebP, or JPG logo file.",
      });
      return;
    }

    if (file.size > 819_200) {
      setSettingsMsg({
        type: "error",
        text: "Logo file must be 800 KB or smaller.",
      });
      return;
    }

    if (file.type === "image/svg+xml") {
      const rawSvg = await file.text();
      const sanitized = rawSvg
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
        .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
        .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/javascript:/gi, "");
      const bytes = new TextEncoder().encode(sanitized);
      let binary = "";
      for (const b of bytes) binary += String.fromCharCode(b);
      setLogoUrl(`data:image/svg+xml;base64,${btoa(binary)}`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth !== img.naturalHeight) {
          setSettingsMsg({
            type: "error",
            text: `Logo must be a square (1:1) image. Uploaded image is ${img.naturalWidth}×${img.naturalHeight} px.`,
          });
          return;
        }
        if (img.naturalWidth > 1024) {
          setSettingsMsg({
            type: "error",
            text: `Logo dimensions (${img.naturalWidth}×${img.naturalHeight} px) exceed the 1024×1024 px limit.`,
          });
          return;
        }
        setLogoUrl(result);
      };
      img.onerror = () => {
        setSettingsMsg({
          type: "error",
          text: "Could not read image dimensions. Try another PNG or SVG file.",
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen bg-transparent">
      <AdminNav
        restaurantName={restaurant.name}
        restaurantSlug={restaurant.slug}
        accentColor={restaurant.accentColor}
        logoUrl={restaurant.logoUrl}
        subscriptionStatus={restaurant.subscriptionStatus}
        userName={userName}
        supportSession={supportSession}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {/* Top Quick Summary Strip */}
        <BlurFade>
          <div className="grid gap-4 sm:grid-cols-3">
            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Subscription Plan
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <p className="font-display text-2xl font-normal text-zinc-900">
                  {restaurant.subscriptionPlan}
                </p>
                <span className="text-xs tabular-nums text-zinc-500">
                  Max {restaurant.maxTables} tables
                </span>
              </div>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-zinc-500">
                Active Team Members
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <p className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-zinc-900">
                  <NumberTicker
                    value={staff.filter((s) => s.isActive).length}
                  />
                </p>
                <span className="text-xs text-zinc-500">
                  Waiters, Kitchen &amp; Managers
                </span>
              </div>
            </MagicCard>

            <BorderBeamCard className="rounded-2xl">
              <div className="flex h-full items-center justify-between gap-3 bg-[#FFF7ED]/70 p-5">
                <div>
                  <p className="text-xs font-medium text-[#C2410C]">
                    Floor &amp; Menu Shortcuts
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-900">
                    Update dishes or QR map
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href="/admin/menu"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#C2410C] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#EA580C]"
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    Menu
                  </Link>
                  <Link
                    href="/admin/tables"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-[#C2410C] transition hover:bg-orange-50"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    2D Map
                  </Link>
                </div>
              </div>
            </BorderBeamCard>
          </div>
        </BlurFade>

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Staff & 4-Digit PIN Access */}
          <section
            aria-label="Staff and 4-digit PIN access"
            className="surface-card flex flex-col gap-5 rounded-2xl p-6 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-normal text-zinc-900">
                  Staff &amp; 4-Digit PIN Access
                </h2>
                <p className="text-xs text-zinc-500">
                  Manage floor waiters, kitchen chefs, and shift managers via
                  /staff-login
                </p>
              </div>
              <span className="rounded-full bg-[#F4F1EC] px-3 py-1 font-mono text-xs font-semibold tabular-nums text-zinc-600">
                {staff.length} Staff
              </span>
            </div>

            {/* Add Staff Form */}
            <form
              onSubmit={handleAddStaff}
              className="grid grid-cols-1 items-end gap-2.5 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3.5 sm:grid-cols-12"
            >
              {staffError && (
                <p className="text-xs font-semibold text-rose-600 sm:col-span-12">
                  {staffError}
                </p>
              )}
              <label className="flex flex-col gap-1 sm:col-span-4">
                <span className="text-xs font-semibold text-zinc-500">
                  Name
                </span>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Tariq Hasan"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="text-xs font-semibold text-zinc-500">
                  Role
                </span>
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(
                      e.target.value as "WAITER" | "KITCHEN" | "MANAGER",
                    )
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
                >
                  <option value="WAITER">Waiter</option>
                  <option value="KITCHEN">Kitchen</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="text-xs font-semibold text-zinc-500">
                  4-Digit PIN
                </span>
                <input
                  type="text"
                  required
                  maxLength={4}
                  pattern="\d{4}"
                  inputMode="numeric"
                  value={staffPin}
                  onChange={(e) =>
                    setStaffPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="e.g. 4829"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-orange-500"
                />
              </label>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={addingStaff}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#C2410C] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {addingStaff ? "..." : "Add"}
                </button>
              </div>
            </form>

            {/* Search & Filters */}
            <div className="space-y-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search staff by name..."
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilter)
                  }
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 outline-none focus:border-orange-500"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active Only</option>
                  <option value="DISABLED">Disabled Only</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "WAITER", "KITCHEN", "MANAGER", "OWNER"] as const).map(
                  (role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setRoleFilter(role)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        roleFilter === role
                          ? "bg-zinc-900 text-white"
                          : "border border-zinc-200 bg-[#FAF8F5] text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      {role === "ALL" ? "All" : role}
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Staff Rows */}
            <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200">
              {filteredStaff.length === 0 ? (
                <p className="p-8 text-center text-xs text-zinc-500">
                  No staff members match the selected filter.
                </p>
              ) : (
                filteredStaff.map((member) => {
                  const isRevealed = Boolean(revealedPinIds[member.id]);
                  const isEditingPin = editingPinId === member.id;

                  return (
                    <div
                      key={member.id}
                      className={`flex flex-wrap items-center justify-between gap-3 p-3.5 ${
                        member.isActive ? "bg-white" : "bg-[#F4F1EC]/70"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            member.isActive
                              ? getAvatarTone(member.role)
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {getInitials(member.name)}
                        </div>
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              member.isActive
                                ? "text-zinc-900"
                                : "text-zinc-500"
                            }`}
                          >
                            {member.name}
                          </p>
                          <p className="text-xs text-zinc-500">{member.role}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {member.role !== "OWNER" && (
                          <>
                            {isEditingPin ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  maxLength={4}
                                  value={editingPinValue}
                                  onChange={(e) =>
                                    setEditingPinValue(
                                      e.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 4),
                                    )
                                  }
                                  placeholder="4 digits"
                                  className="w-20 rounded-lg border border-zinc-300 px-2 py-1 text-center font-mono text-xs font-bold tracking-widest outline-none focus:border-orange-500"
                                />
                                <button
                                  type="button"
                                  disabled={updatingPin}
                                  onClick={() => handleSaveEditedPin(member.id)}
                                  className="rounded-lg bg-[#C2410C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPinId(null);
                                    setEditingPinValue("");
                                  }}
                                  className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-2.5 py-1">
                                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-800">
                                    {member.pin
                                      ? isRevealed
                                        ? member.pin
                                        : "••••"
                                      : "No PIN"}
                                  </span>
                                  {member.pin && (
                                    <button
                                      type="button"
                                      onClick={() => toggleRevealPin(member.id)}
                                      title={
                                        isRevealed ? "Hide PIN" : "Show PIN"
                                      }
                                      aria-label={
                                        isRevealed ? "Hide PIN" : "Show PIN"
                                      }
                                      className="text-zinc-500 hover:text-zinc-900"
                                    >
                                      {isRevealed ? (
                                        <EyeOff className="h-3.5 w-3.5" />
                                      ) : (
                                        <Eye className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPinId(member.id);
                                    setEditingPinValue(member.pin || "");
                                  }}
                                  title="Edit PIN"
                                  aria-label="Edit PIN"
                                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleStaffActive(member)}
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                                member.isActive
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"
                              }`}
                            >
                              {member.isActive ? "Active" : "Disabled"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: Restaurant Settings Card */}
          <section
            aria-label="Restaurant settings"
            className="flex flex-col gap-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs lg:col-span-5"
          >
            <div>
              <h2 className="text-xl font-bold text-zinc-900">
                Restaurant Settings
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Configure guest Wi-Fi, menu branding, reviews, and tax rate.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              {settingsMsg && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    settingsMsg.type === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {settingsMsg.text}
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-800">
                  Restaurant Code (Staff Login &amp; QR URL)
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={48}
                  value={restaurantCode}
                  onChange={(e) =>
                    setRestaurantCode(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, "-")
                        .replace(/-+/g, "-"),
                    )
                  }
                  placeholder="spice-garden"
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-orange-500 focus:bg-white"
                />
                <p className="mt-1 text-[11px] text-amber-700">
                  Used on /staff-login and /m/{restaurantCode || "code"}/... —
                  reprint table QR cards if changed.
                </p>
              </label>

              <div>
                <span className="mb-2 block text-xs font-semibold text-zinc-800">
                  Restaurant Logo (Header Brand)
                </span>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs"
                    style={!logoUrl ? { backgroundColor: accentColor } : undefined}
                  >
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={`${restaurant.name} logo preview`}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImagePlus className="h-5 w-5 text-white/90" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs transition hover:border-orange-300 hover:text-[#C2410C]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        {logoUrl ? "Change Logo" : "Upload Logo"}
                        <input
                          type="file"
                          accept="image/png,image/svg+xml,image/webp,image/jpeg"
                          onChange={(e) => void handleLogoFileChange(e)}
                          className="sr-only"
                        />
                      </label>
                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => setLogoUrl("")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] text-zinc-500">
                      Square (1:1) · PNG, SVG, WebP or JPG · Max 800 KB (shown in
                      top headers)
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-zinc-800">
                  Brand Accent Color
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {PRESET_ACCENT_COLORS.map((swatch) => {
                    const selected =
                      accentColor.toUpperCase() === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={swatch.label}
                        onClick={() => setAccentColor(swatch.hex)}
                        style={{ backgroundColor: swatch.hex }}
                        className={`h-8 w-8 rounded-full transition ${
                          selected
                            ? "ring-2 ring-zinc-900 ring-offset-2"
                            : "border border-zinc-200 hover:scale-105"
                        }`}
                      />
                    );
                  })}
                  <input
                    type="color"
                    aria-label="Custom accent color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-8 w-8 cursor-pointer rounded-full border border-zinc-200 bg-white p-0.5"
                  />
                  <span className="ml-1 font-mono text-xs text-zinc-500">
                    {accentColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-800">
                  Guest Wi-Fi SSID
                </span>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="SpiceGarden_Guest_5G"
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-800">
                  Guest Wi-Fi Password
                </span>
                <div className="relative">
                  <input
                    type={showWifiPassword ? "text" : "password"}
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Enter guest Wi-Fi password"
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] py-2.5 pl-3.5 pr-10 font-mono text-sm outline-none focus:border-orange-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWifiPassword((prev) => !prev)}
                    aria-label={
                      showWifiPassword
                        ? "Hide Wi-Fi password"
                        : "Show Wi-Fi password"
                    }
                    className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-900"
                  >
                    {showWifiPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  Encrypted at rest; unlocked for guests after order
                  confirmation.
                </p>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-800">
                  Google Maps Review URL
                </span>
                <input
                  type="url"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  placeholder="https://g.page/r/..."
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-800">
                  VAT %
                </span>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={vatPercent}
                    onChange={(e) => setVatPercent(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] py-2.5 pl-3.5 pr-10 text-sm tabular-nums outline-none focus:border-orange-500 focus:bg-white"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-2.5 text-xs font-semibold text-zinc-500">
                    %
                  </span>
                </div>
              </label>

              <button
                type="submit"
                disabled={savingSettings}
                className="btn-tactile-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {savingSettings ? <ButtonSpinner /> : <Save className="h-4 w-4" />}
                {savingSettings ? "Saving..." : "Save Restaurant Settings"}
              </button>
            </form>
          </section>
        </div>

        {/* Guest Reviews & Collected Payments */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <MessageSquareHeart className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Guest Feedback &amp; Settled Bills
                </h2>
                <p className="text-xs text-zinc-500">
                  Private write-only customer contacts &amp; verified dining
                  reviews
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
                <p className="text-[11px] font-semibold text-emerald-700">
                  Settled Payments ({paidPaymentsCount})
                </p>
                <p className="font-mono text-sm font-extrabold tabular-nums text-emerald-800">
                  ৳{collectedRevenue.toFixed(0)}
                </p>
              </div>
            </div>
          </div>

          {recentReviews.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No guest reviews submitted yet. Reviews from settled table
              sessions will appear here.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentReviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-zinc-800 shadow-2xs">
                      {review.tableLabel}
                    </span>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < review.rating
                              ? "fill-amber-400 text-amber-500"
                              : "text-zinc-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-700">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  )}
                  {(review.customerName || review.customerPhone) && (
                    <p className="mt-2 font-mono text-[11px] text-zinc-500">
                      {[review.customerName, review.customerPhone]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
