"use client";

import { ArrowRight, KeyRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const NAV_ANCHORS = [
  { href: "#bento-features", label: "Platform" },
  { href: "#how-it-works", label: "Workflow" },
  { href: "#compare", label: "Compare" },
  { href: "#pricing", label: "Pricing" },
];

/**
 * Smoothly scrolls to a landing page section with cubic easing and sticky-header offset.
 */
export function LandingNavLinks() {
  const [activeHash, setActiveHash] = useState<string>("");

  function handleAnchorClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    const id = href.replace("#", "");
    const target = document.getElementById(id);
    if (!target) return;

    e.preventDefault();
    setActiveHash(href);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const headerOffset = 76;
    const targetY =
      target.getBoundingClientRect().top + window.scrollY - headerOffset;

    if (reducedMotion) {
      window.scrollTo(0, targetY);
      window.history.replaceState(null, "", href);
      return;
    }

    const startY = window.scrollY;
    const distance = targetY - startY;
    const duration = Math.min(760, Math.max(420, Math.abs(distance) * 0.32));
    const startedAt = performance.now();

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number) => {
      const elapsed = now - startedAt;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(progress);
      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        window.history.replaceState(null, "", href);
      }
    };

    window.requestAnimationFrame(step);
  }

  return (
    <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
      {NAV_ANCHORS.map((item) => {
        const active = activeHash === item.href;
        return (
          <a
            key={item.href}
            href={item.href}
            onClick={(e) => handleAnchorClick(e, item.href)}
            className={cn(
              "cursor-pointer text-sm font-medium transition duration-150",
              active
                ? "text-[#2F5D46]"
                : "text-[#5F665E] hover:text-[#1C211E]",
            )}
          >
            {item.label}
          </a>
        );
      })}

      <Link
        href="/staff-login"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2F5D46]/25 bg-[#E3EAE4] px-3.5 py-1.5 text-xs font-semibold text-[#2F5D46] transition duration-150 hover:border-[#2F5D46] hover:bg-[#2F5D46] hover:text-[#F6F5F1] dark:border-[#78B997]/30 dark:hover:bg-[#2F5D46] dark:hover:text-[#F6F5F1]"
      >
        <KeyRound className="h-3.5 w-3.5" />
        Staff PIN
      </Link>
    </nav>
  );
}

/**
 * Loamwell-style one-shot scroll reveal (.reveal -> .reveal.is-visible).
 * Animates 28px upward + opacity fade in 280ms ease-out and stays visible.
 */
export function ScrollReveal({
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

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn("reveal", visible && "is-visible", className)}
    >
      {children}
    </div>
  );
}

/**
 * Scroll-linked SVG circular progress ring inspired by Loamwell's SoilClock.
 * Tracks the #how-it-works section's scroll position with 0.12 lerp smoothing.
 */
export function ServiceClock({
  targetId = "how-it-works",
}: {
  targetId?: string;
}) {
  const [minutes, setMinutes] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMinutes(15);
      return;
    }

    let current = 0;
    let rafId = 0;

    const tick = () => {
      const section = document.getElementById(targetId);
      let target = 0;
      if (section) {
        const rect = section.getBoundingClientRect();
        const raw =
          (window.innerHeight * 0.52 - rect.top) / Math.max(rect.height, 1);
        const clamped = Math.max(0, Math.min(1, raw));
        target = clamped * 15;
      }

      current += (target - current) * 0.12;
      if (Math.abs(target - current) < 0.01) {
        current = target;
      }

      setMinutes(current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetId]);

  const progress = Math.max(0, Math.min(1, minutes / 15));
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - progress);
  const theta = progress * Math.PI * 2;
  const dotX = 50 + r * Math.sin(theta);
  const dotY = 50 - r * Math.cos(theta);

  const stageLabel =
    minutes < 4
      ? "Guest scans QR"
      : minutes < 9
        ? "Waiter verifies"
        : minutes < 13
          ? "Kitchen fires"
          : "Split & settled";

  return (
    <div className="rounded-2xl border border-[#E1DED4] bg-[#FBFAF7] p-5 shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12]">
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full">
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#E1DED4"
              strokeWidth="5"
            />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#2F5D46"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 50 50)"
            />
            <circle
              cx={dotX}
              cy={dotY}
              r="4.5"
              fill="#2F5D46"
              stroke="#FBFAF7"
              strokeWidth="2"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-xl font-semibold tabular-nums text-[#1C211E]">
              {Math.round(minutes)}m
            </span>
            <span className="text-[10px] font-medium text-[#5F665E]">
              of 15m
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2F5D46]">
            Dining Cycle
          </p>
          <p className="font-display mt-0.5 text-lg font-semibold text-[#1C211E]">
            {stageLabel}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#5F665E]">
            Scroll to step through the live table-to-kitchen flow.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Loamwell-style sticky bottom conversion bar that slides in below the hero.
 */
export function StickyConversionBar() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShown(window.scrollY > 440);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden={!shown}
      className={cn(
        "sticky-conversion-bar fixed inset-x-0 bottom-0 z-40 border-t border-[#E1DED4] bg-[#FBFAF7]/95 backdrop-blur-sm shadow-[0_-6px_28px_#1c211e1a]",
        shown && "is-shown",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <div className="min-w-0">
          <p className="font-display truncate text-base font-semibold text-[#1C211E]">
            TableOS — Every table connected.
          </p>
          <p className="hidden truncate text-xs text-[#5F665E] sm:block">
            14-day full access · Zero hardware lock-in · Setup in under 5
            minutes
          </p>
        </div>
        <Link
          href="/register"
          className="btn-lift inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#2F5D46] px-4 py-2.5 text-xs font-semibold text-[#F6F5F1] shadow-[0_1px_2px_#1c211e0a,0_10px_28px_#1c211e12] hover:bg-[#264B39] sm:text-sm"
        >
          Start Free Trial
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
