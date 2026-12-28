"use client";

import { useEffect, useRef, useState } from "react";
import type { GamesCopy } from "@/lib/guest-games-copy";
import { cn } from "@/lib/utils";

const TARGET = 3;

type Phase =
  | { name: "idle" }
  | { name: "wait" }
  | { name: "go" }
  | { name: "over"; winner: 0 | 1; early: boolean };

/** Two people sit at opposite ends of the phone, so the far side is upside down. */
export function QuickHands({ t }: { t: GamesCopy }) {
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const champion = scores[0] >= TARGET ? 0 : scores[1] >= TARGET ? 1 : null;

  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    if (champion !== null) setScores([0, 0]);
    setPhase({ name: "wait" });
    timer.current = setTimeout(
      () => setPhase({ name: "go" }),
      1500 + Math.random() * 3000,
    );
  }

  function tap(player: 0 | 1) {
    if (phase.name !== "wait" && phase.name !== "go") return;
    clearTimeout(timer.current);
    const early = phase.name === "wait";
    const winner = early ? (player === 0 ? 1 : 0) : player;
    setPhase({ name: "over", winner, early });
    setScores(([a, b]) => (winner === 0 ? [a + 1, b] : [a, b + 1]));
  }

  function words(player: 0 | 1): string {
    if (champion !== null) return t.wins(t.player(champion + 1));
    if (phase.name === "wait") return t.duel.ready;
    if (phase.name === "go") return t.duel.go;
    if (phase.name === "over") {
      if (phase.winner === player) return t.duel.won;
      return phase.early ? t.duel.early : t.duel.lost;
    }
    return t.player(player + 1);
  }

  const side = (player: 0 | 1) => (
    <button
      type="button"
      // On press, not on release: the first finger down wins.
      onPointerDown={() => tap(player)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") tap(player);
      }}
      className={cn(
        "game-side",
        phase.name === "go" && "is-go",
        phase.name === "over" && phase.winner === player && "is-won",
        player === 0 && "rotate-180",
      )}
    >
      <span className="type-title">{words(player)}</span>
      <span className="tabular-nums">
        {t.player(player + 1)}: {scores[player]}/{TARGET}
      </span>
    </button>
  );

  const busy = phase.name === "wait" || phase.name === "go";
  return (
    <div className="space-y-3">
      <p className="text-(--text-muted)">{t.duel.how}</p>
      {side(0)}
      <button
        type="button"
        disabled={busy}
        onClick={start}
        className="ui-button is-primary w-full"
      >
        {phase.name === "idle"
          ? t.start
          : champion !== null
            ? t.again
            : t.duel.next}
      </button>
      {side(1)}
    </div>
  );
}
