"use client";

import {
  CircleDot,
  Drama,
  Hand,
  Hash,
  Heart,
  Layers,
  type LucideIcon,
  Timer,
  Utensils,
} from "lucide-react";
import { type ComponentType, useState } from "react";
import { ActItOut } from "@/components/guest-games/act-it-out";
import { FastTaps } from "@/components/guest-games/fast-taps";
import { FourInARow } from "@/components/guest-games/four-in-a-row";
import { MemoryPairs } from "@/components/guest-games/memory-pairs";
import { QuickHands } from "@/components/guest-games/quick-hands";
import { SpinTheSpoon } from "@/components/guest-games/spin-the-spoon";
import { TicTacToe } from "@/components/guest-games/tic-tac-toe";
import { Sheet } from "@/components/ui/app-kit";
import { GUEST_COPY, type GuestLang } from "@/lib/guest-copy";
import { GAMES_COPY, type GamesCopy } from "@/lib/guest-games-copy";

type GameId = keyof GamesCopy["names"];

/** Games for the whole table come first. */
const GAMES: {
  id: GameId;
  icon: LucideIcon;
  players: keyof GamesCopy["players"];
  Game: ComponentType<{ t: GamesCopy }>;
}[] = [
  { id: "act", icon: Drama, players: "group", Game: ActItOut },
  { id: "spoon", icon: Utensils, players: "group", Game: SpinTheSpoon },
  { id: "duel", icon: Hand, players: "two", Game: QuickHands },
  { id: "memory", icon: Layers, players: "two", Game: MemoryPairs },
  { id: "four", icon: CircleDot, players: "oneOrTwo", Game: FourInARow },
  { id: "ttt", icon: Hash, players: "oneOrTwo", Game: TicTacToe },
  { id: "tap", icon: Timer, players: "turns", Game: FastTaps },
];

export function GuestGamesPanel({
  lang,
  unlocked,
}: {
  lang: GuestLang;
  unlocked: boolean;
}) {
  const t = GAMES_COPY[lang];
  const [openId, setOpenId] = useState<GameId | null>(null);
  const open = GAMES.find((game) => game.id === openId);

  return (
    <section id="table-games" className="scroll-mt-4 space-y-4">
      <div className="flex gap-3 rounded-2xl bg-(--surface-container) p-4">
        <Heart
          aria-hidden
          className="game-heart mt-2 h-6 w-6 shrink-0 text-(--accent-text)"
        />
        <div>
          <p className="type-title">{t.noteTitle}</p>
          <p className="mt-2">{t.note}</p>
        </div>
      </div>

      <h2 className="font-semibold">{t.title}</h2>
      {unlocked ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {GAMES.map(({ id, icon: Icon, players }) => (
            <li key={id} className="last:col-span-2 sm:last:col-span-3">
              <button
                type="button"
                onClick={() => setOpenId(id)}
                className="game-tile"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-(--surface-container) text-(--accent-text)">
                  <Icon aria-hidden className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">
                    {t.names[id]}
                  </span>
                  <span className="type-small block text-(--text-muted)">
                    {t.players[players]}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-(--text-muted)">{t.locked}</p>
      )}

      {open && (
        <Sheet
          title={t.names[open.id]}
          closeLabel={GUEST_COPY[lang].close}
          onClose={() => setOpenId(null)}
        >
          <open.Game t={t} />
        </Sheet>
      )}
    </section>
  );
}
