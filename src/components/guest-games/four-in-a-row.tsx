"use client";

import { useEffect, useState } from "react";
import {
  FOUR_COLS,
  FOUR_ROWS,
  fourBotMove,
  type FourDisc,
  fourDrop,
  fourLine,
  place,
} from "@/lib/guest-games";
import type { GamesCopy } from "@/lib/guest-games-copy";
import { cn } from "@/lib/utils";
import { OpponentChoice, Scoreboard } from "./parts";

const EMPTY: FourDisc[] = Array(FOUR_COLS * FOUR_ROWS).fill(null);
const COLUMNS = Array.from({ length: FOUR_COLS }, (_, col) => col);
const ROWS = Array.from({ length: FOUR_ROWS }, (_, row) => row);

export function FourInARow({ t }: { t: GamesCopy }) {
  const [vsBot, setVsBot] = useState(false);
  const [board, setBoard] = useState(EMPTY);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const line = fourLine(board);
  const full = !line && board.every(Boolean);
  const names: [string, string] = [t.player(1), vsBot ? t.phone : t.player(2)];

  function play(col: number) {
    const cell = fourDrop(board, col);
    if (cell < 0 || line) return;
    const next = place(board, cell, turn);
    setBoard(next);
    if (fourLine(next)) {
      setScores(([a, b]) => (turn === 1 ? [a + 1, b] : [a, b + 1]));
    } else setTurn(turn === 1 ? 2 : 1);
  }

  useEffect(() => {
    if (!vsBot || turn !== 2 || line || full) return;
    const timer = setTimeout(() => play(fourBotMove(board)), 500);
    return () => clearTimeout(timer);
  });

  function reset() {
    setBoard(EMPTY);
    setTurn(1);
  }

  return (
    <div className="space-y-4">
      <OpponentChoice
        t={t}
        vsBot={vsBot}
        onChange={(bot) => {
          setVsBot(bot);
          setScores([0, 0]);
          reset();
        }}
      />
      <Scoreboard
        names={names}
        scores={scores}
        active={line || full ? null : turn === 1 ? 0 : 1}
      />
      <p role="status" className="text-center font-semibold">
        {line
          ? t.wins(names[turn - 1])
          : full
            ? t.drawn
            : t.turn(names[turn - 1])}
      </p>
      <div className="game-four">
        {COLUMNS.map((col) => {
          const cells = ROWS.map((row) => row * FOUR_COLS + col);
          return (
            <button
              key={col}
              type="button"
              onClick={() => {
                if (vsBot && turn === 2) return;
                play(col);
              }}
              aria-label={`${t.four.column(col + 1)}, ${
                fourDrop(board, col) < 0
                  ? t.four.full
                  : `${cells.filter((cell) => board[cell]).length}/${FOUR_ROWS}`
              }`}
              className="game-four-column"
            >
              {cells.map((cell, row) => (
                <span key={cell} className="game-hole">
                  {board[cell] && (
                    <span
                      className={cn(
                        `game-disc is-${board[cell]}`,
                        line?.includes(cell) && "is-winner",
                      )}
                      style={{ "--rows": row + 1 } as React.CSSProperties}
                    />
                  )}
                </span>
              ))}
            </button>
          );
        })}
      </div>
      <p className="type-small text-center text-(--text-muted)">{t.four.how}</p>
      <button
        type="button"
        onClick={reset}
        className={cn("ui-button w-full", (line || full) && "is-primary")}
      >
        {t.again}
      </button>
    </div>
  );
}
