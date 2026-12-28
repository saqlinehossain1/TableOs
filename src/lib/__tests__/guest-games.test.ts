import { describe, expect, it } from "vitest";
import {
  FOUR_COLS,
  FOUR_ROWS,
  fourBotMove,
  type FourDisc,
  fourDrop,
  fourLine,
  place,
  shuffle,
  tttBotMove,
  type TttMark,
  tttWinner,
} from "@/lib/guest-games";
import { GAMES_COPY } from "@/lib/guest-games-copy";

const ttt = (text: string) =>
  [...text].map((c) => (c === "." ? null : c)) as TttMark[];

/** Drops discs in order, starting with player 1. */
function four(columns: number[]): FourDisc[] {
  let board: FourDisc[] = Array(FOUR_COLS * FOUR_ROWS).fill(null);
  columns.forEach((col, turn) => {
    board = place(board, fourDrop(board, col), turn % 2 === 0 ? 1 : 2);
  });
  return board;
}

describe("tic-tac-toe", () => {
  it("finds a winner, a draw and an open board", () => {
    expect(tttWinner(ttt("XXXOO...."))).toBe("X");
    expect(tttWinner(ttt("O..XO.X.O"))).toBe("O");
    expect(tttWinner(ttt("XOXXOOOXX"))).toBe("DRAW");
    expect(tttWinner(ttt("XO......."))).toBeNull();
  });

  it("wins before it blocks, and blocks before anything else", () => {
    expect(tttBotMove(ttt("XX.OO...."))).toBe(5);
    expect(tttBotMove(ttt("XX.O....."))).toBe(2);
    expect(tttBotMove(ttt("XOXXOOOXX"))).toBe(-1);
  });
});

describe("four in a row", () => {
  it("finds lines across, down and on both diagonals", () => {
    expect(fourLine(four([0, 0, 1, 1, 2, 2, 3]))).toHaveLength(4);
    expect(fourLine(four([0, 1, 0, 1, 0, 1, 0]))).toHaveLength(4);
    expect(fourLine(four([0, 1, 1, 2, 2, 3, 2, 3, 3, 5, 3]))).toHaveLength(4);
    expect(fourLine(four([5, 4, 4, 3, 3, 2, 3, 2, 2, 0, 2]))).toHaveLength(4);
  });

  it("does not join the end of one row to the start of the next", () => {
    const board: FourDisc[] = Array(FOUR_COLS * FOUR_ROWS).fill(null);
    for (const cell of [4, 5, 6, 7]) board[cell] = 1;
    expect(fourLine(board)).toBeNull();
  });

  it("refuses a full column", () => {
    expect(fourDrop(four([0, 0, 0, 0, 0, 0]), 0)).toBe(-1);
  });

  it("lets the phone win, block and avoid setting up the next player", () => {
    expect(fourBotMove(four([0, 5, 0, 5, 1, 5, 1]))).toBe(5);
    expect(fourBotMove(four([0, 5, 0, 4, 0]))).toBe(0);
    for (let i = 0; i < 40; i++) {
      const col = fourBotMove(four([2, 2, 3]));
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(FOUR_COLS);
    }
  });
});

describe("shuffle", () => {
  it("keeps every card and leaves the original alone", () => {
    const cards = [1, 1, 2, 2, 3, 3];
    expect(shuffle(cards).sort()).toEqual(cards);
    expect(cards).toEqual([1, 1, 2, 2, 3, 3]);
  });
});

describe("translations", () => {
  it("offer the same games, words, tasks and questions in both languages", () => {
    const paths = (value: unknown, at = ""): string[] =>
      typeof value !== "object" || value === null
        ? [at]
        : Object.entries(value).flatMap(([key, child]) =>
            paths(child, `${at}.${key}`),
          );
    expect(paths(GAMES_COPY.bn)).toEqual(paths(GAMES_COPY.en));
  });
});
