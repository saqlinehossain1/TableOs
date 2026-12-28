"use client";

import { useEffect, useState } from "react";
import type { GamesCopy } from "@/lib/guest-games-copy";
import { cn } from "@/lib/utils";

const ROUND_SECONDS = 10;

export function FastTaps({ t }: { t: GamesCopy }) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [count, setCount] = useState(0);
  const [best, setBest] = useState(0);
  // Fingers are still tapping when time runs out: do not start a new round.
  const [resting, setResting] = useState(false);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setEndsAt(null);
        setResting(true);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [endsAt]);

  useEffect(() => {
    if (!resting) return;
    const timer = setTimeout(() => setResting(false), 1200);
    return () => clearTimeout(timer);
  }, [resting]);

  function press() {
    if (resting) return;
    if (endsAt === null) {
      setCount(0);
      setLeft(ROUND_SECONDS);
      setEndsAt(Date.now() + ROUND_SECONDS * 1000);
      return;
    }
    setCount(count + 1);
    setBest(Math.max(best, count + 1));
  }

  return (
    <div className="space-y-4 text-center">
      <p>{t.tap.how}</p>
      <p className="type-title tabular-nums">{count}</p>
      <p className="flex justify-center gap-6 tabular-nums">
        <span>{t.left(left)}</span>
        <span>{t.tap.best(best)}</span>
      </p>
      <button
        type="button"
        onClick={press}
        className={cn(
          "ui-button min-h-28! w-full",
          endsAt !== null && "is-primary",
        )}
      >
        {endsAt !== null ? t.tap.now : t.start}
      </button>
    </div>
  );
}
