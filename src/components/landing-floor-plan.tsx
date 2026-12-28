"use client";

import { Crown, Hand, QrCode } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";

/**
 * Sizes and moves are in hundredths of the plan's width, so the hand and the
 * tables stay together at any size. `from` is how far away a table starts, and
 * must match the stops of floorHand in landing-motion.css.
 */
const TABLES = [
  { name: "VIP-1", seats: "8 seats", box: [6, 8, 34, 26], from: [20, 56], at: 0 },
  { name: "Table 1", seats: "2 seats", box: [50, 8, 19, 19], round: true, from: [15, 56], at: 840 },
  { name: "Table 2", seats: "4 seats", box: [75, 8, 19, 19], round: true },
  { name: "Table 6", seats: "10 seats", box: [40, 40, 54, 18], from: [10, 30], at: 1680 },
  { name: "Table 4", seats: "6 seats", box: [6, 40, 26, 18], from: [30, 32], at: 2520, reserved: true },
];

const unit = (value: number) => `${value}cqw`;

export function FloorPlan() {
  const planRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const plan = planRef.current;
    if (!plan) return;

    // Plays once the plan is well in view, and gets ready again after it leaves.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          delete plan.dataset.play;
          void plan.offsetWidth;
          plan.dataset.play = "waiting";
        } else if (entry.intersectionRatio >= 0.6) {
          plan.dataset.play = "playing";
        }
      },
      { threshold: [0, 0.6], rootMargin: "0px 0px -64px 0px" },
    );
    observer.observe(plan);
    return () => observer.disconnect();
  }, []);

  return (
    <ul ref={planRef} className="floor-plan">
      {TABLES.map((table, index) => {
        const [x, y, w, h] = table.box;
        const style = {
          "--x": unit(x),
          "--y": unit(y),
          "--w": unit(w),
          "--h": unit(h),
          "--n": index,
          ...(table.round && { "--r": "50%" }),
          ...(table.from && {
            "--dx": unit(table.from[0]),
            "--dy": unit(table.from[1]),
            "--at": `${table.at}ms`,
          }),
        } as CSSProperties;

        return (
          <li key={table.name} className="contents">
            <span aria-hidden className="floor-spot" style={style} />
            <span
              className={`floor-table ${table.from ? "is-carried" : ""} ${table.round ? "is-round" : ""} ${
                index === 0 ? "border-amber-600! dark:border-amber-400!" : ""
              }`}
              style={style}
            >
              {index === 0 && (
                <Crown
                  aria-hidden
                  className="h-5 w-5 text-amber-700 dark:text-amber-300"
                />
              )}
              <span className="font-semibold max-sm:text-[length:var(--type-small)]">
                {table.name}
              </span>
              <span className="type-small text-(--text-muted)">
                {table.seats}
              </span>
              {table.reserved && (
                <span className="floor-reserved">
                  <span
                    aria-hidden
                    className="font-semibold max-sm:text-[length:var(--type-small)]"
                  >
                    {table.name}
                  </span>
                  <span className="type-small">Reserved</span>
                </span>
              )}
              <span aria-hidden className="floor-qr">
                <QrCode className="h-4 w-4" />
              </span>
            </span>
          </li>
        );
      })}
      <li aria-hidden className="floor-hand">
        <Hand className="h-9 w-9 -translate-x-1/2 translate-y-1 fill-(--surface)" />
      </li>
    </ul>
  );
}
