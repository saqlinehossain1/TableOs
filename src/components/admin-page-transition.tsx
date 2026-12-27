"use client";

import { usePathname } from "next/navigation";

export function AdminPageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="animate-admin-page-in">
      {children}
    </div>
  );
}
