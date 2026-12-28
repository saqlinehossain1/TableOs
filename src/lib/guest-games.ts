/** Rules for the table games. No screen code here, so they can be tested. */

export type TttMark = "X" | "O" | null;

/** A copy with one cell filled. Array.with is missing on older phones. */
export function place<T>(board: readonly T[], index: number, value: T): T[] {
  return board.map((cell, i) => (i === index ? value : cell));
}

const TTT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function tttWinner(board: TttMark[]): "X" | "O" | "DRAW" | null {
  for (const [a, b, c] of TTT_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return board.every(Boolean) ? "DRAW" : null;
}

export function tttBotMove(board: TttMark[]): number {
  const empty = board.flatMap((mark, i) => (mark === null ? [i] : []));
  if (empty.length === 0) return -1;
  // Win if possible, else stop the other side from winning.
  for (const mark of ["O", "X"] as const) {
    const hit = empty.find((i) => tttWinner(place(board, i, mark)) === mark);
    if (hit !== undefined) return hit;
  }
  if (board[4] === null) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

export const FOUR_COLS = 6;
export const FOUR_ROWS = 6;
export type FourDisc = 1 | 2 | null;

/** The lowest free cell of a column, or -1 when it is full. */
export function fourDrop(board: FourDisc[], col: number): number {
  for (let row = FOUR_ROWS - 1; row >= 0; row--) {
    const cell = row * FOUR_COLS + col;
    if (board[cell] === null) return cell;
  }
  return -1;
}

/** The four winning cells, or null. */
export function fourLine(board: FourDisc[]): number[] | null {
  const steps = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let row = 0; row < FOUR_ROWS; row++) {
    for (let col = 0; col < FOUR_COLS; col++) {
      const disc = board[row * FOUR_COLS + col];
      if (!disc) continue;
      for (const [dr, dc] of steps) {
        const endRow = row + dr * 3;
        const endCol = col + dc * 3;
        if (endRow >= FOUR_ROWS || endCol < 0 || endCol >= FOUR_COLS) continue;
        const line = [0, 1, 2, 3].map(
          (n) => (row + dr * n) * FOUR_COLS + col + dc * n,
        );
        if (line.every((cell) => board[cell] === disc)) return line;
      }
    }
  }
  return null;
}

/** The column the phone (disc 2) plays, or -1 when the board is full. */
export function fourBotMove(board: FourDisc[]): number {
  const open = Array.from({ length: FOUR_COLS }, (_, col) => col).filter(
    (col) => fourDrop(board, col) >= 0,
  );
  if (open.length === 0) return -1;
  const wins = (from: FourDisc[], col: number, disc: 1 | 2) => {
    const cell = fourDrop(from, col);
    return cell >= 0 && fourLine(place(from, cell, disc)) !== null;
  };
  for (const disc of [2, 1] as const) {
    const hit = open.find((col) => wins(board, col, disc));
    if (hit !== undefined) return hit;
  }
  // Do not hand over the cell on top, then prefer the middle.
  const safe = open.filter(
    (col) => !wins(place(board, fourDrop(board, col), 2), col, 1),
  );
  const middle = (FOUR_COLS - 1) / 2;
  return [...(safe.length > 0 ? safe : open)].sort(
    (a, b) =>
      Math.abs(a - middle) +
      Math.random() -
      (Math.abs(b - middle) + Math.random()),
  )[0];
}

export function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
