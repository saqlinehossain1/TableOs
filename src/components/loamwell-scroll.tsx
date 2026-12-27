"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const RING_RADIUS = 42;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * Progress ring that follows the reader through the steps of one service.
 * It only changes when the page scrolls.
 */
export function ServiceClock({
  targetId = "how-it-works",
}: {
  targetId?: string;
}) {
  const [minutes, setMinutes] = useState(0);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const section = document.getElementById(targetId);
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const raw =
        (window.innerHeight * 0.52 - rect.top) / Math.max(rect.height, 1);
      setMinutes(Math.max(0, Math.min(1, raw)) * 15);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [targetId]);

  const progress = minutes / 15;
  const stage =
    minutes < 2
      ? "Guest scans"
      : minutes < 5
        ? "Waiter confirms"
        : minutes < 13
          ? "Kitchen cooks"
          : "Bill is settled";

  return (
    <div aria-hidden className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="5"
          />
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--accent-text)"
            strokeWidth="5"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
            transform="rotate(-90 50 50)"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums">
          {Math.round(minutes)} min
        </span>
      </div>
      <p className="font-semibold">{stage}</p>
    </div>
  );
}

/**
 * Bottom bar that keeps the trial link in reach between the hero and the
 * closing section, where the same button is already on screen.
 */
export function StickyConversionBar() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setShown(visible.size === 0);
    });

    for (const id of ["hero", "start", "footer"]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      inert={!shown}
      className={cn(
        "sticky-conversion-bar fixed inset-x-0 bottom-0 z-40 border-t border-(--border-subtle) bg-(--surface) pb-[env(safe-area-inset-bottom)]",
        shown && "is-shown",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 sm:px-8">
        <p className="type-small font-medium">14 days free, every feature</p>
        <Link
          href="/register"
          className="landing-button type-small min-h-11 px-5"
        >
          Start free trial
        </Link>
      </div>
    </div>
  );
}
