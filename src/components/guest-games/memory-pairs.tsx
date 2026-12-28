"use client";

import { Cake, Coffee, Fish, IceCreamCone, Pizza, Soup } from "lucide-react";
import { useEffect, useState } from "react";
import { shuffle } from "@/lib/guest-games";
import type { GamesCopy } from "@/lib/guest-games-copy";
import { cn } from "@/lib/utils";
import { Scoreboard } from "./parts";

const ICONS = [Pizza, Coffee, Fish, IceCreamCone, Cake, Soup];
const deal = () => shuffle([...ICONS.keys(), ...ICONS.keys()]);

export function MemoryPairs({ t }: { t: GamesCopy }) {
  const [cards, setCards] = useState(deal);
  const [open, setOpen] = useState<number[]>([]);
  // Which player found the card, by card position.
  const [found, setFound] = useState<Record<number, 0 | 1>>({});
  const [turn, setTurn] = useState<0 | 1>(0);

  const scores = [0, 1].map(
    (player) => Object.values(found).filter((by) => by === player).length / 2,
  ) as [number, number];
  const over = scores[0] + scores[1] === ICONS.length;
  const names: [string, string] = [t.player(1), t.player(2)];

  // A wrong pair stays up long enough for both people to remember it.
  useEffect(() => {
    if (open.length !== 2) return;
    const timer = setTimeout(() => {
      setOpen([]);
      setTurn(turn === 0 ? 1 : 0);
    }, 1000);
    return () => clearTimeout(timer);
  }, [open, turn]);

  function flip(index: number) {
    if (open.length === 2 || open.includes(index) || index in found) return;
    if (open.length === 0) {
      setOpen([index]);
    } else if (cards[open[0]] === cards[index]) {
      setFound({ ...found, [open[0]]: turn, [index]: turn });
      setOpen([]);
    } else setOpen([open[0], index]);
  }

  function reset() {
    setCards(deal());
    setOpen([]);
    setFound({});
    setTurn(0);
  }

  return (
    <div className="space-y-4">
      <Scoreboard names={names} scores={scores} active={over ? null : turn} />
      <p role="status" className="text-center font-semibold">
        {!over
          ? t.turn(names[turn])
          : scores[0] === scores[1]
            ? t.drawn
            : t.wins(names[scores[0] > scores[1] ? 0 : 1])}
      </p>
      <div className="mx-auto grid max-w-sm grid-cols-4 gap-2">
        {cards.map((kind, index) => {
          const Icon = ICONS[kind];
          const up = index in found || open.includes(index);
          return (
            <button
              key={index}
              type="button"
              onClick={() => flip(index)}
              aria-label={`${t.memory.card(index + 1)}, ${
                up ? t.memory.items[kind] : t.memory.hidden
              }`}
              className={cn(
                "game-card",
                up && "is-up",
                index in found && "is-found",
              )}
            >
              {up && <Icon aria-hidden className="game-pop h-8 w-8" />}
            </button>
          );
        })}
      </div>
      <p className="type-small text-center text-(--text-muted)">
        {t.memory.how}
      </p>
      <button
        type="button"
        onClick={reset}
        className={cn("ui-button w-full", over && "is-primary")}
      >
        {t.again}
      </button>
    </div>
  );
}
