"use client";

import { Eye, EyeOff, Pencil, Plus, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";
import type { AdminRestaurantInfo, StaffItem } from "@/components/admin-dashboard";
import { BlurFade } from "@/components/motion-primitives";

type RoleFilter = "ALL" | "WAITER" | "KITCHEN" | "MANAGER" | "OWNER";
type StatusFilter = "ALL" | "ACTIVE" | "DISABLED";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarTone(role: StaffItem["role"]): string {
  if (role === "MANAGER" || role === "OWNER") {
    return "bg-[#E3EAE4] text-[#2F5D46]";
  }
  if (role === "KITCHEN") {
    return "bg-amber-100 text-amber-800";
  }
  return "bg-indigo-50 text-indigo-700";
}

export function StaffManager({
  restaurant,
  initialStaff,
}: {
  userName: string;
  restaurant: AdminRestaurantInfo;
  initialStaff: StaffItem[];
  supportSession?: { impersonatorName: string };
}) {
  const [staff, setStaff] = useState<StaffItem[]>(initialStaff);
  const [staffName, setStaffName] = useState("");
  const [staffRole, setStaffRole] = useState<"WAITER" | "KITCHEN" | "MANAGER">(
    "WAITER",
  );
  const [staffPin, setStaffPin] = useState("");
  const [staffError, setStaffError] = useState<string | null>(null);
  const [addingStaff, setAddingStaff] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [revealedPinIds, setRevealedPinIds] = useState<Record<string, boolean>>(
    {},
  );
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [editingPinValue, setEditingPinValue] = useState("");
  const [updatingPin, setUpdatingPin] = useState(false);

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return staff.filter((member) => {
      if (roleFilter !== "ALL" && member.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && !member.isActive) return false;
      if (statusFilter === "DISABLED" && member.isActive) return false;
      if (query && !member.name.toLowerCase().includes(query)) return false;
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
    } catch {
      setStaffError("Network error while adding staff member.");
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

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-8 pb-24 md:pb-10 md:pl-28">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#1C211E]">
              Staff &amp; 4-Digit PIN Access
            </h2>
            <p className="text-xs text-[#5F665E]">
              Manage floor waiters, kitchen chefs, and shift managers via
              /staff-login
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E1DED4] bg-[#FBFAF7] px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#1C211E]">
            <Users className="h-3.5 w-3.5 text-[#2F5D46]" />
            {staff.filter((s) => s.isActive).length} Active · {staff.length}{" "}
            Total
          </span>
        </div>

        <BlurFade>
          <section
            aria-label="Staff and 4-digit PIN access"
            className="surface-card flex flex-col gap-5 rounded-2xl p-6"
          >
            {/* Add Staff Form */}
            <form
              onSubmit={handleAddStaff}
              className="grid grid-cols-1 items-end gap-3 rounded-xl border border-[#E1DED4] bg-[#F6F5F1] p-4 sm:grid-cols-12"
            >
              {staffError && (
                <p className="text-xs font-semibold text-rose-600 sm:col-span-12">
                  {staffError}
                </p>
              )}
              <label className="flex flex-col gap-1 sm:col-span-4">
                <span className="text-xs font-semibold text-[#5F665E]">
                  Name
                </span>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Tariq Hasan"
                  className="w-full rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-3 py-2 text-sm outline-none focus:border-[#2F5D46]"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="text-xs font-semibold text-[#5F665E]">
                  Role
                </span>
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(
                      e.target.value as "WAITER" | "KITCHEN" | "MANAGER",
                    )
                  }
                  className="w-full rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-3 py-2 text-sm outline-none focus:border-[#2F5D46]"
                >
                  <option value="WAITER">Waiter</option>
                  <option value="KITCHEN">Kitchen</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="text-xs font-semibold text-[#5F665E]">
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
                  className="w-full rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-[#2F5D46]"
                />
              </label>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={addingStaff}
                  style={{ backgroundColor: restaurant.accentColor }}
                  className="btn-lift inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-[#F6F5F1] hover:brightness-95 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {addingStaff ? "..." : "Add"}
                </button>
              </div>
            </form>

            {/* Search & Filters */}
            <div className="space-y-3">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5F665E]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search staff by name..."
                    className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2F5D46]"
                  />
                </div>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilter)
                  }
                  className="rounded-xl border border-[#E1DED4] bg-[#FBFAF7] px-3 py-2 text-xs font-semibold text-[#1C211E] outline-none focus:border-[#2F5D46]"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active Only</option>
                  <option value="DISABLED">Disabled Only</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "WAITER", "KITCHEN", "MANAGER", "OWNER"] as const).map(
                  (role) => {
                    const active = roleFilter === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setRoleFilter(role)}
                        style={
                          active
                            ? {
                                backgroundColor: restaurant.accentColor,
                                color: "#F6F5F1",
                              }
                            : undefined
                        }
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? "shadow-xs"
                            : "border border-[#E1DED4] bg-[#F6F5F1] text-[#5F665E] hover:text-[#1C211E]"
                        }`}
                      >
                        {role === "ALL" ? "All" : role}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Staff Rows */}
            <div className="divide-y divide-[#E1DED4] overflow-hidden rounded-xl border border-[#E1DED4]">
              {filteredStaff.length === 0 ? (
                <p className="p-8 text-center text-xs text-[#5F665E]">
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
                        member.isActive ? "bg-[#FBFAF7]" : "bg-[#EDEBE4]/70"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            member.isActive
                              ? getAvatarTone(member.role)
                              : "bg-[#EDEBE4] text-[#5F665E]"
                          }`}
                        >
                          {getInitials(member.name)}
                        </div>
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              member.isActive
                                ? "text-[#1C211E]"
                                : "text-[#5F665E]"
                            }`}
                          >
                            {member.name}
                          </p>
                          <p className="text-xs text-[#5F665E]">
                            {member.role}
                          </p>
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
                                  className="w-20 rounded-lg border border-[#E1DED4] bg-[#F6F5F1] px-2 py-1 text-center font-mono text-xs font-bold tracking-widest outline-none focus:border-[#2F5D46]"
                                />
                                <button
                                  type="button"
                                  disabled={updatingPin}
                                  onClick={() => handleSaveEditedPin(member.id)}
                                  style={{
                                    backgroundColor: restaurant.accentColor,
                                  }}
                                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-[#F6F5F1] hover:brightness-95 disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPinId(null);
                                    setEditingPinValue("");
                                  }}
                                  className="cursor-pointer rounded-lg border border-[#E1DED4] px-2 py-1 text-xs text-[#5F665E] hover:bg-[#EDEBE4]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1.5 rounded-xl border border-[#E1DED4] bg-[#F6F5F1] px-2.5 py-1">
                                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1C211E]">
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
                                      className="cursor-pointer text-[#5F665E] hover:text-[#1C211E]"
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
                                  className="cursor-pointer rounded-lg p-1.5 text-[#5F665E] hover:bg-[#EDEBE4] hover:text-[#1C211E]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleStaffActive(member)}
                              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                                member.isActive
                                  ? "bg-[#E3EAE4] text-[#2F5D46] hover:brightness-95"
                                  : "bg-[#EDEBE4] text-[#5F665E]"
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
        </BlurFade>
      </main>
  );
}
