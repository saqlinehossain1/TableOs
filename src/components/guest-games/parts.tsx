import type { GamesCopy } from "@/lib/guest-games-copy";

export function OpponentChoice({
  t,
  vsBot,
  onChange,
}: {
  t: GamesCopy;
  vsBot: boolean;
  onChange: (vsBot: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {[false, true].map((bot) => (
        <button
          key={String(bot)}
          type="button"
          aria-pressed={vsBot === bot}
          onClick={() => onChange(bot)}
          className="ui-choice px-2!"
        >
          {bot ? t.bot : t.two}
        </button>
      ))}
    </div>
  );
}

/** Two scores, with the player whose turn it is marked. */
export function Scoreboard({
  names,
  scores,
  active,
}: {
  names: [string, string];
  scores: [number, number];
  active: 0 | 1 | null;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {names.map((name, index) => (
        <p
          key={index}
          className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 ${
            active === index
              ? "border-(--accent-text) font-semibold"
              : "border-(--border-subtle) text-(--text-muted)"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden
              className={`game-disc is-${index + 1} h-4! w-4!`}
            />
            {name}
          </span>
          <span className="tabular-nums">{scores[index]}</span>
        </p>
      ))}
    </div>
  );
}
