"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({
  redirectTo = "/login",
  className = "",
  baseClassName = "ui-button",
  label = "Sign out",
  busyLabel = "Signing out...",
  failedLabel = "No connection. Try again.",
}: {
  redirectTo?: string;
  className?: string;
  baseClassName?: string;
  label?: string;
  busyLabel?: string;
  /** Takes the place of the label when the request did not get through. */
  failedLabel?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setLoading(true);
    setFailed(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push(redirectTo);
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`${baseClassName} ${className}`}
    >
      <LogOut aria-hidden className="h-4 w-4" />
      <span aria-live="polite">
        {loading ? busyLabel : failed ? failedLabel : label}
      </span>
    </button>
  );
}
