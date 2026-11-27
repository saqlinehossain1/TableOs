import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Staff PIN Login",
};

export default function StaffLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
