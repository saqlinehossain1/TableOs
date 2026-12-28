"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** The clock reading when each step begins, plus the finished one. */
const STEP_MINUTES = [0, 2, 12, 15];

function stageLabel(minutes: number) {
  if (minutes < 2) return "Guest scans";
  if (minutes < 5) return "Waiter confirms";
  if (minutes < 12) return "Kitchen cooks";
  return "Bill is settled";
}

/**
 * One service as a clock beside its three steps. The ring fills as the reader
 * moves down the list, and the step being read is highlighted. Before
 * JavaScript, or with reduced motion, it shows the finished service.
 */
export function ServiceTimeline({
  title,
  steps,
}: {
  title: string;
  steps: { time: string; title: string; detail: string }[];
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const firstHalf = useRef<HTMLSpanElement>(null);
  const secondHalf = useRef<HTMLSpanElement>(null);
  const [minutes, setMinutes] = useState(15);
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const show = (value: number) => {
      const turn = (value / 15) * 360;
      if (firstHalf.current) {
        firstHalf.current.style.transform = `rotate(${Math.min(turn, 180) - 180}deg)`;
      }
      if (secondHalf.current) {
        secondHalf.current.style.transform = `rotate(${Math.max(turn, 180) - 360}deg)`;
      }
      setMinutes(Math.round(value));
    };

    const measure = () => {
      frame = 0;
      if (reduced.matches) {
        show(15);
        setCurrent(null);
        return;
      }
      const items = Array.from(listRef.current?.children ?? []);
      const line = window.innerHeight * 0.55;
      let value = 0;
      let active = 0;
      items.forEach((item, index) => {
        const rect = item.getBoundingClientRect();
        if (rect.top > line) return;
        const from = STEP_MINUTES[index];
        const to = STEP_MINUTES[index + 1];
        // The last step finishes halfway, while it is still being read.
        const span = index === items.length - 1 ? rect.height / 2 : rect.height;
        value = from + Math.min((line - rect.top) / span, 1) * (to - from);
        active = index;
      });
      show(value);
      setCurrent(active);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:col-span-5">
        <h2 className="type-title mb-8 max-w-[18ch]">{title}</h2>
        <div aria-hidden className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0">
            <span className="absolute inset-0 rounded-full border-5 border-(--border-subtle)" />
            <span className="clock-half is-first">
              <span ref={firstHalf} />
            </span>
            <span className="clock-half is-second">
              <span ref={secondHalf} />
            </span>
            <span className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums">
              {minutes} min
            </span>
          </div>
          <p className="font-semibold">{stageLabel(minutes)}</p>
        </div>
      </div>
      <ol ref={listRef} className="lg:col-span-7">
        {steps.map((item, index) => (
          <li
            key={item.title}
            data-current={current === null ? undefined : current === index}
            className="service-step relative isolate py-10 md:py-14"
          >
            <p className="type-small font-semibold text-(--accent-text)">
              {item.time}
            </p>
            <h3 className="mt-2 font-semibold">{item.title}</h3>
            <p className="mt-2 max-w-[56ch] text-(--text-muted)">
              {item.detail}
            </p>
          </li>
        ))}
      </ol>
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

    for (const id of ["hero", "pricing", "contact", "start", "footer"]) {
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
