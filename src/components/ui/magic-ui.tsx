"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Magic UI-style interactive spotlight card that subtly tracks cursor glow.
 */
export function MagicCard({
  children,
  className,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  const content = (
    <>
      {coords && !disabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-200"
          style={{
            background: `radial-gradient(240px circle at ${coords.x}px ${coords.y}px, rgba(47, 93, 70, 0.09), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full w-full">{children}</div>
    </>
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setCoords(null)}
        className={cn(
          "surface-card relative overflow-hidden text-left transition duration-200",
          !disabled && "hover:-translate-y-0.5 hover:border-[#2F5D46]/50",
          className,
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(null)}
      className={cn("surface-card relative overflow-hidden", className)}
    >
      {content}
    </div>
  );
}

/**
 * Animated number counter (NumberTicker) for KPIs and revenue metrics.
 */
export function NumberTicker({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    prevRef.current = value;
    if (start === end) {
      setDisplay(end);
      return;
    }
    const duration = 450;
    const startedAt = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-US");

  return (
    <span className={cn("tabular-nums", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Magic UI-style TypingAnimation for hero headlines on initial load.
 * Respects prefers-reduced-motion by rendering full text immediately.
 */
export function TypingAnimation({
  prefixText = "",
  highlightText,
  durationMs = 34,
  className,
  highlightClassName,
  cursorClassName,
}: {
  prefixText?: string;
  highlightText: string;
  durationMs?: number;
  className?: string;
  highlightClassName?: string;
  cursorClassName?: string;
}) {
  const fullText = `${prefixText}${highlightText}`;
  const [charCount, setCharCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setCharCount(fullText.length);
      setDone(true);
      return;
    }

    setCharCount(0);
    setDone(false);
    let current = 0;

    const timer = window.setInterval(() => {
      current += 1;
      setCharCount(current);
      if (current >= fullText.length) {
        window.clearInterval(timer);
        setDone(true);
      }
    }, durationMs);

    return () => window.clearInterval(timer);
  }, [fullText, durationMs]);

  const typedPrefix = prefixText.slice(0, Math.min(charCount, prefixText.length));
  const typedHighlight =
    charCount > prefixText.length
      ? highlightText.slice(0, charCount - prefixText.length)
      : "";

  return (
    <span className={className}>
      <span>{typedPrefix}</span>
      {typedHighlight && (
        <span className={highlightClassName}>{typedHighlight}</span>
      )}
      <span
        aria-hidden="true"
        className={cn(
          "ml-1 inline-block h-[0.82em] w-[2.5px] translate-y-[0.06em] rounded-full bg-[#EA580C] align-baseline",
          done ? "animate-pulse opacity-60" : "animate-pulse",
          cursorClassName,
        )}
      />
    </span>
  );
}

/**
 * Tactile ShimmerButton CTA with subtle sweep sheen.
 */
export function ShimmerButton({
  children,
  className,
  onClick,
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "btn-tactile-primary relative cursor-pointer overflow-hidden",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="animate-btn-sheen pointer-events-none absolute inset-0"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

/**
 * Subtle animated perimeter glow wrapper for featured cards and pricing tiers.
 */
export function BorderBeamCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-3xl bg-gradient-to-br from-[#EA580C]/45 via-amber-300/40 to-emerald-400/35 p-[1.5px] shadow-[0_18px_40px_-18px_rgba(234,88,12,0.32)]",
        className,
      )}
    >
      <div className="h-full w-full rounded-[calc(1.5rem-1.5px)] bg-white">
        {children}
      </div>
    </div>
  );
}

/**
 * Accessible Next.js Link styled with ShimmerButton sheen effect (avoids button-in-anchor nesting).
 */
export function ShimmerLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "btn-tactile-primary relative inline-flex cursor-pointer items-center justify-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="animate-btn-sheen pointer-events-none absolute inset-0"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </Link>
  );
}
