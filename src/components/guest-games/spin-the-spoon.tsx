"use client";

import { useEffect, useRef, useState } from "react";
import type { GamesCopy } from "@/lib/guest-games-copy";

const SPIN_MS = 2600;

/** The spoon points at a real person, so nobody has to type names. */
export function SpinTheSpoon({ t }: { t: GamesCopy }) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [task, setTask] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function spin() {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSpinning(true);
    setAngle((now) => now + 1440 + Math.random() * 360);
    timer.current = setTimeout(
      () => {
        setSpinning(false);
        // Never the same task twice in a row.
        setTask((last) => {
          const count = t.spoon.tasks.length;
          if (last === null) return Math.floor(Math.random() * count);
          return (last + 1 + Math.floor(Math.random() * (count - 1))) % count;
        });
      },
      still ? 200 : SPIN_MS,
    );
  }

  return (
    <div className="space-y-4 text-center">
      <p className="text-(--text-muted)">{t.spoon.how}</p>
      <div className="game-plate" aria-hidden>
        <svg
          viewBox="0 0 40 200"
          className="game-spoon"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <ellipse cx="20" cy="34" rx="17" ry="28" />
          <path d="M16.5 58h7l2.5 122a6 6 0 0 1-12 0z" />
        </svg>
      </div>
      <div role="status" className="grid min-h-24 content-center">
        {task !== null && !spinning && (
          <div className="game-pop">
            <p className="text-(--text-muted)">{t.spoon.result}</p>
            <p className="font-semibold">{t.spoon.tasks[task]}</p>
          </div>
        )}
      </div>
      <button
        type="button"
        disabled={spinning}
        onClick={spin}
        className="ui-button is-primary min-h-14! w-full"
      >
        {t.spoon.spin}
      </button>
    </div>
  );
}
