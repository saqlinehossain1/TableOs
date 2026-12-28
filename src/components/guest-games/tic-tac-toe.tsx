"use client";

import { useEffect, useState } from "react";
import type { GamesCopy } from "@/lib/guest-games-copy";
import { place, tttBotMove, type TttMark, tttWinner } from "@/lib/guest-games";
import { cn } from "@/lib/utils";
import { OpponentChoice } from "./parts";

const EMPTY: TttMark[] = Array(9).fill(null);

export function TicTacToe({ t }: { t: GamesCopy }) {
  const [vsBot, setVsBot] = useState(false);
  const [board, setBoard] = useState(EMPTY);
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [scores, setScores] = useState({ X: 0, O: 0, DRAW: 0 });
  const winner = tttWinner(board);

  function play(index: number, mark: "X" | "O") {
    const next = place(board, index, mark);
    const result = tttWinner(next);
    setBoard(next);
    if (result) setScores((s) => ({ ...s, [result]: s[result] + 1 }));
    else setTurn(mark === "X" ? "O" : "X");
  }

  useEffect(() => {
    if (!vsBot || turn !== "O" || winner) return;
    const timer = setTimeout(() => play(tttBotMove(board), "O"), 400);
    return () => clearTimeout(timer);
  });

  function reset() {
    setBoard(EMPTY);
    setTurn("X");
  }

  const nameOf = (mark: "X" | "O") => (mark === "O" && vsBot ? t.phone : mark);

  return (
    <div className="space-y-4">
      <OpponentChoice
        t={t}
        vsBot={vsBot}
        onChange={(bot) => {
          setVsBot(bot);
          setScores({ X: 0, O: 0, DRAW: 0 });
          reset();
        }}
      />
      <p role="status" className="text-center font-semibold">
        {winner === "DRAW"
          ? t.drawn
          : winner
            ? t.wins(nameOf(winner))
            : t.turn(nameOf(turn))}
      </p>
      <div className="mx-auto grid max-w-72 grid-cols-3 gap-2">
        {board.map((mark, index) => (
          <button
            key={index}
            type="button"
            onClick={() => {
              if (mark || winner || (vsBot && turn === "O")) return;
              play(index, turn);
            }}
            aria-label={`${t.square(index + 1)}, ${mark ?? t.empty}`}
            className={cn(
              "type-title grid aspect-square place-items-center rounded-xl border border-(--border-control) bg-(--surface)",
              mark === "O" && "text-(--accent-text)",
            )}
          >
            {mark && <span className="game-pop">{mark}</span>}
          </button>
        ))}
      </div>
      <p className="flex flex-wrap justify-center gap-x-6 tabular-nums">
        <span>X {scores.X}</span>
        <span>
          {nameOf("O")} {scores.O}
        </span>
        <span>
          {t.draws} {scores.DRAW}
        </span>
      </p>
      <button
        type="button"
        onClick={reset}
        className={cn("ui-button w-full", winner && "is-primary")}
      >
        {t.again}
      </button>
    </div>
  );
}
