import { QrCode } from "lucide-react";

export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2F5D46] text-[#F6F5F1]">
        <QrCode aria-hidden className="h-5 w-5" />
      </span>
      <span className="wordmark font-display">TableOS</span>
    </span>
  );
}
