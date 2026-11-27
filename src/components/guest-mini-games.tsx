"use client";

import { Bot, RotateCcw, Trophy, Users, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type CellValue = "X" | "O" | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: CellValue[]): CellValue | "DRAW" | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return board.every(Boolean) ? "DRAW" : null;
}

function chooseBotMove(board: CellValue[]): number {
  const empty = board
    .map((v, i) => (v === null ? i : -1))
    .filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "O";
    if (checkWinner(copy) === "O") return idx;
  }
  // Block player win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "X";
    if (checkWinner(copy) === "X") return idx;
  }
  if (board[4] === null) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

export function GuestMiniGames({ lang }: { lang: "en" | "bn" }) {
  const [gameTab, setGameTab] = useState<"ttt" | "tap">("ttt");

  // Tic-Tac-Toe state
  const [vsBot, setVsBot] = useState(true);
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const winner = checkWinner(board);

  // Tap Reflex 10-second Challenge state
  const [tapActive, setTapActive] = useState(false);
  const [tapTimeLeft, setTapTimeLeft] = useState(10);
  const [tapCount, setTapCount] = useState(0);
  const [bestTapScore, setBestTapScore] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!vsBot || turn !== "O" || winner) return;
    const t = setTimeout(() => {
      const move = chooseBotMove(board);
      if (move >= 0) {
        const next = [...board];
        next[move] = "O";
        const result = checkWinner(next);
        setBoard(next);
        setTurn("X");
        if (result === "O") {
          setScores((s) => ({ ...s, O: s.O + 1 }));
        } else if (result === "DRAW") {
          setScores((s) => ({ ...s, draws: s.draws + 1 }));
        }
      }
    }, 320);
    return () => clearTimeout(t);
  }, [vsBot, turn, winner, board]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function handleCellTap(index: number) {
    if (board[index] || winner) return;
    if (vsBot && turn === "O") return;

    const next = [...board];
    next[index] = turn;
    const result = checkWinner(next);
    setBoard(next);

    if (result === "X") {
      setScores((s) => ({ ...s, X: s.X + 1 }));
    } else if (result === "O") {
      setScores((s) => ({ ...s, O: s.O + 1 }));
    } else if (result === "DRAW") {
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      setTurn(turn === "X" ? "O" : "X");
    }
  }

  function resetTtt() {
    setBoard(Array(9).fill(null));
    setTurn("X");
  }

  function startTapChallenge() {
    if (timerRef.current) clearInterval(timerRef.current);
    setTapCount(0);
    setTapTimeLeft(10);
    setTapActive(true);
    timerRef.current = setInterval(() => {
      setTapTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setTapActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleSpiceTap() {
    if (!tapActive) return;
    setTapCount((prev) => {
      const next = prev + 1;
      setBestTapScore((b) => Math.max(b, next));
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-1">
        <button
          type="button"
          onClick={() => setGameTab("ttt")}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            gameTab === "ttt"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500"
          }`}
        >
          Tic-Tac-Toe
        </button>
        <button
          type="button"
          onClick={() => setGameTab("tap")}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            gameTab === "tap"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500"
          }`}
        >
          10s Tap Rush
        </button>
      </div>

      {gameTab === "ttt" ? (
        <div className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setVsBot(true);
                  resetTtt();
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  vsBot
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600"
                }`}
              >
                <Bot className="h-3 w-3" />
                vs Chef Bot
              </button>
              <button
                type="button"
                onClick={() => {
                  setVsBot(false);
                  resetTtt();
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  !vsBot
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600"
                }`}
              >
                <Users className="h-3 w-3" />2 Players
              </button>
            </div>

            <button
              type="button"
              onClick={resetTtt}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <RotateCcw className="h-3 w-3" />
              {lang === "bn" ? "আবার" : "Reset"}
            </button>
          </div>

          <div className="mt-3 flex justify-center gap-4 font-mono text-xs font-bold">
            <span className="text-[#C2410C]">X: {scores.X}</span>
            <span className="text-zinc-500">Draw: {scores.draws}</span>
            <span className="text-emerald-700">
              {vsBot ? "Bot" : "O"}: {scores.O}
            </span>
          </div>

          <div className="mx-auto mt-3 grid max-w-[240px] grid-cols-3 gap-2">
            {board.map((cell, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellTap(idx)}
                className={`flex h-[74px] items-center justify-center rounded-2xl border bg-white text-2xl font-extrabold shadow-xs transition active:scale-95 ${
                  cell === "X"
                    ? "border-orange-300 text-[#C2410C]"
                    : cell === "O"
                      ? "border-emerald-300 text-emerald-700"
                      : "border-zinc-200 hover:border-orange-200"
                }`}
              >
                {cell}
              </button>
            ))}
          </div>

          <p className="mt-3 text-center text-xs font-bold text-zinc-700">
            {winner === "DRAW"
              ? lang === "bn"
                ? "ড্র হয়েছে! আরেকবার খেলুন।"
                : "It's a draw! Play again."
              : winner
                ? lang === "bn"
                  ? `${winner} জিতেছে!`
                  : `${winner === "O" && vsBot ? "Chef Bot" : `Player ${winner}`} wins!`
                : lang === "bn"
                  ? `${turn}-এর চাল`
                  : `${turn === "O" && vsBot ? "Chef Bot thinking..." : `Player ${turn}'s turn`}`}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-5 text-center">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-mono text-zinc-800 shadow-2xs">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              {tapTimeLeft}s left
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 font-mono text-amber-800">
              <Trophy className="h-3.5 w-3.5" />
              Best: {bestTapScore}
            </span>
          </div>

          <p className="mt-4 font-mono text-4xl font-extrabold tabular-nums text-zinc-900">
            {tapCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {lang === "bn"
              ? "১০ সেকেন্ডে যত দ্রুত পারেন ট্যাপ করুন!"
              : "Tap as fast as you can in 10 seconds!"}
          </p>

          <div className="mt-4">
            {tapActive ? (
              <button
                type="button"
                onClick={handleSpiceTap}
                className="btn-tactile-primary flex h-24 w-full items-center justify-center rounded-2xl text-lg font-extrabold active:scale-95"
              >
                TAP! 🔥
              </button>
            ) : (
              <button
                type="button"
                onClick={startTapChallenge}
                className="btn-tactile-dark w-full rounded-2xl py-3.5 text-sm font-bold"
              >
                {tapCount > 0
                  ? lang === "bn"
                    ? `আবার খেলুন (স্কোর: ${tapCount})`
                    : `Play Again (Last: ${tapCount})`
                  : lang === "bn"
                    ? "১০ সেকেন্ড চ্যালেঞ্জ শুরু করুন"
                    : "Start 10s Challenge"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
