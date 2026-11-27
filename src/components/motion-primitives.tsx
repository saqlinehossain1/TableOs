"use client";

import {
  BellRing,
  ChefHat,
  Crown,
  Gamepad2,
  Globe,
  KeyRound,
  Map as MapIcon,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Wifi,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function BlurFade({
  children,
  delayMs = 0,
  className,
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ animationDelay: `${delayMs}ms` }}
      className={cn(
        visible ? "animate-blur-slide" : "opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MarqueeStrip({
  items,
  className,
}: {
  items: { label: string; tag?: string }[];
  className?: string;
}) {
  const doubled = [...items, ...items];

  return (
    <div
      className={cn(
        "relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
        className,
      )}
    >
      <div className="animate-marquee gap-4">
        {doubled.map((item, idx) => (
          <div
            key={`${item.label}-${idx}`}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-800 shadow-xs"
          >
            <span className="h-2 w-2 rounded-full bg-[#EA580C]" />
            <span>{item.label}</span>
            {item.tag && (
              <span className="rounded-full bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                {item.tag}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const CLOUD_NODES = [
  { icon: QrCode, label: "Table QR", tone: "bg-[#FFF7ED] text-[#C2410C]", delay: "0s" },
  { icon: MapIcon, label: "2D Map", tone: "bg-amber-50 text-amber-700", delay: "0.4s" },
  { icon: BellRing, label: "Waiter Call", tone: "bg-rose-50 text-rose-600", delay: "0.8s" },
  { icon: ChefHat, label: "Dark KDS", tone: "bg-zinc-900 text-orange-400", delay: "1.2s" },
  { icon: KeyRound, label: "4-Pin Auth", tone: "bg-emerald-50 text-emerald-700", delay: "0.6s" },
  { icon: Wifi, label: "Guest Wi-Fi", tone: "bg-sky-50 text-sky-700", delay: "1.0s" },
  { icon: Gamepad2, label: "Mini Games", tone: "bg-indigo-50 text-indigo-600", delay: "1.4s" },
  { icon: Globe, label: "EN / বাংলা", tone: "bg-[#F4F1EC] text-zinc-800", delay: "0.2s" },
  { icon: Crown, label: "VIP Tables", tone: "bg-amber-100 text-amber-800", delay: "1.6s" },
  { icon: Star, label: "Reviews", tone: "bg-emerald-50 text-emerald-700", delay: "0.9s" },
  { icon: ShieldCheck, label: "Multi-Tenant", tone: "bg-zinc-100 text-zinc-800", delay: "0.5s" },
  { icon: Sparkles, label: "Session Resume", tone: "bg-orange-100 text-[#C2410C]", delay: "1.1s" },
];

export function HospitalityIconCloud() {
  return (
    <div className="relative flex flex-wrap items-center justify-center gap-2.5 py-2">
      {CLOUD_NODES.map((node) => {
        const Icon = node.icon;
        return (
          <div
            key={node.label}
            style={{ animationDelay: node.delay }}
            className="animate-float-slow inline-flex items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white px-3 py-2 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-orange-300 hover:shadow-md"
          >
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-xl",
                node.tone,
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-bold text-zinc-800">
              {node.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
