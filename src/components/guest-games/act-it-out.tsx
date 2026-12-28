"use client";

import { useEffect, useState } from "react";
import { shuffle } from "@/lib/guest-games";
import type { GamesCopy } from "@/lib/guest-games-copy";

const ROUND_SECONDS = 60;

export function ActItOut({ t }: { t: GamesCopy }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [endsAt, setEndsAt] = useState(0);
  const [left, setLeft] = useState(ROUND_SECONDS);
  // Positions, so the word follows when the guest changes language.
  const [order, setOrder] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);

  // Counts against the clock, so a sleeping phone does not stretch the round.
  useEffect(() => {
    if (phase !== "play") return;
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) setPhase("done");
    }, 250);
    return () => clearInterval(timer);
  }, [phase, endsAt]);

  function start() {
    // Words from the last round come back only when the list runs out.
    if (order.length - at < 12) {
      setOrder(shuffle([...t.act.words.keys()]));
      setAt(0);
    } else setAt(at + 1);
    setScore(0);
    setLeft(ROUND_SECONDS);
    setEndsAt(Date.now() + ROUND_SECONDS * 1000);
    setPhase("play");
  }

  function next(right: boolean) {
    if (right) setScore(score + 1);
    setAt(at + 1 < order.length ? at + 1 : 0);
  }

  if (phase === "play") {
    return (
      <div className="space-y-4 text-center">
        <p className="font-semibold tabular-nums">{t.left(left)}</p>
        <div className="grid min-h-48 place-items-center rounded-2xl bg-(--accent-contrast) p-6 text-(--photo-ink)">
          <p key={at} role="status" className="game-pop type-title">
            {t.act.words[order[at]]}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => next(false)}
            className="ui-button min-h-16!"
          >
            {t.act.skip}
          </button>
          <button
            type="button"
            onClick={() => next(true)}
            className="ui-button is-primary min-h-16!"
          >
            {t.act.right}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      {phase === "done" ? (
        <div role="status" className="py-6">
          <p className="type-title">{t.act.done(score)}</p>
          <p className="mt-2 text-(--text-muted)">{t.act.pass}</p>
        </div>
      ) : (
        <p>{t.act.how}</p>
      )}
      <button
        type="button"
        onClick={start}
        className="ui-button is-primary min-h-14! w-full"
      >
        {phase === "done" ? t.again : t.start}
      </button>
    </div>
  );
}
