"use client";

import { Check } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import eveningPhoto from "@/assets/landing/evening.jpg";
import guestPhoto from "@/assets/landing/guest.jpg";
import kitchenPhoto from "@/assets/landing/kitchen.jpg";
import waiterPhoto from "@/assets/landing/waiter.jpg";
import { cn } from "@/lib/utils";

const CHIP = "type-small rounded-full px-3 py-1 font-medium";

const PAYMENT_MIX = [
  { label: "Cash", share: 30, tone: "bg-[#2F5D46] dark:bg-[#78B997]" },
  { label: "Card", share: 38, tone: "bg-[#7A8F6A]" },
  { label: "bKash", share: 32, tone: "bg-[#C08A3E]" },
];

/** Each strip is printed below the ticket when the order moves on. */
const STRIPS = [
  { title: "Waiter confirmed", detail: "Ready in 15 min" },
  { title: "Kitchen cooked it", detail: "Out in 14 min" },
  { title: "Bill paid", detail: "bKash, ৳1,250" },
];

const SCENES: {
  tab: string;
  title: string;
  caption: string;
  photo: StaticImageData;
  /** Keeps the subject in frame on tall, narrow screens. */
  focus: string;
  aside: ReactNode;
}[] = [
  {
    tab: "Guest",
    title: "At the table",
    caption: "The guest scans the code on the table and orders in the browser.",
    photo: guestPhoto,
    focus: "object-[78%_50%]",
    aside: (
      <>
        <p className="font-semibold">Guest Wi-Fi</p>
        <p className="type-small mt-1 text-(--text-muted)">
          Opens after the waiter confirms
        </p>
      </>
    ),
  },
  {
    tab: "Waiter",
    title: "With the waiter",
    caption:
      "The waiter checks the table is real, sets a time and sends it on.",
    photo: waiterPhoto,
    focus: "object-[45%_60%]",
    aside: (
      <>
        <p className="font-semibold">How long will it take?</p>
        <div className="mt-3 flex flex-wrap gap-2 tabular-nums">
          <span className={cn(CHIP, "bg-(--surface-low)")}>10 min</span>
          <span className={cn(CHIP, "bg-(--accent-contrast) text-[#F6F5F1]")}>
            15 min
          </span>
          <span className={cn(CHIP, "bg-(--surface-low)")}>20 min</span>
        </div>
      </>
    ),
  },
  {
    tab: "Kitchen",
    title: "In the kitchen",
    caption: "The ticket appears on the kitchen screen and the timer starts.",
    photo: kitchenPhoto,
    focus: "object-center",
    aside: (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold tabular-nums">#103, Table 2</p>
          <span className={cn(CHIP, "bg-(--accent-contrast) text-[#F6F5F1]")}>
            Ready
          </span>
        </div>
        <ul className="mt-2">
          <li>1 × Butter Chicken</li>
          <li>2 × Garlic Naan</li>
        </ul>
      </>
    ),
  },
  {
    tab: "Owner",
    title: "In the day's report",
    caption: "When the bill is paid, it lands in the day's sales report.",
    photo: eveningPhoto,
    focus: "object-[38%_50%]",
    aside: (
      <>
        <p className="font-semibold">Paid today</p>
        <p className="mt-1 text-[length:var(--type-title)] font-semibold leading-tight tabular-nums">
          ৳48,650
        </p>
        <div
          aria-hidden
          className="mb-2 mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full"
        >
          {PAYMENT_MIX.map((item) => (
            <div
              key={item.label}
              className={item.tone}
              style={{ width: `${item.share}%` }}
            />
          ))}
        </div>
        <p className="type-small text-(--text-muted)">
          {PAYMENT_MIX.map((item) => `${item.label} ${item.share}%`).join(", ")}
        </p>
      </>
    ),
  },
];

/** Where each scene rests, and where the next one takes over (0 to 1). */
const REST_POINTS = [0, 0.36, 0.64, 1];
const HANDOVERS = [0.21, 0.5, 0.79];

function TicketHead({ className, hidden }: { className?: string; hidden?: boolean }) {
  return (
    <div aria-hidden={hidden} className={cn("order-ticket-head", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold tabular-nums">Order #104</p>
        <p className="order-ticket-note type-small">Table VIP-1</p>
      </div>
      <ul>
        <li>2 × Mutton Kacchi</li>
        <li>1 × Mint Borhani</li>
      </ul>
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold tabular-nums">৳1,250</p>
        <p className="order-ticket-note type-small tabular-nums">7:42 PM</p>
      </div>
    </div>
  );
}

function TicketStrip({
  index,
  className,
  hidden,
}: {
  index: number;
  className?: string;
  hidden?: boolean;
}) {
  const strip = STRIPS[index];
  return (
    <div
      aria-hidden={hidden}
      className={cn("order-ticket-strip", className)}
      style={{ zIndex: 4 - index }}
    >
      <div>
        <p className="font-semibold">{strip.title}</p>
        <p className="order-ticket-note type-small tabular-nums">
          {strip.detail}
        </p>
      </div>
      <Check aria-hidden className="order-ticket-check h-6 w-6 shrink-0" />
    </div>
  );
}

function Backdrop({ index }: { index: number }) {
  const { photo, focus } = SCENES[index];
  return (
    <>
      <Image
        src={photo}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        className={cn("object-cover", focus)}
      />
      <span className="order-shade absolute inset-0" />
    </>
  );
}

const scene = (index: number) =>
  ({
    "--scene": `orderScene${index + 1}`,
    "--copy": `orderCopy${index + 1}`,
  }) as CSSProperties;

/**
 * One order, followed through the room. On wide screens the stage stays put and
 * the scroll position drives it (see landing-motion.css). Everywhere else, and
 * without JavaScript or motion, the four scenes simply follow each other.
 */
export function OrderStory() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const progress =
        -rect.top / Math.max(rect.height - window.innerHeight, 1);
      setCurrent(HANDOVERS.filter((point) => progress >= point).length);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function goTo(index: number, behavior: ScrollBehavior) {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const rect = track.getBoundingClientRect();
    window.scrollTo({
      top:
        window.scrollY +
        rect.top +
        REST_POINTS[index] * (rect.height - stage.offsetHeight),
      behavior,
    });
  }

  function handleKeyDown(event: KeyboardEvent) {
    const focused = tabRefs.current.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (focused < 0) return;
    const last = SCENES.length - 1;
    const next = {
      ArrowRight: focused === last ? 0 : focused + 1,
      ArrowLeft: focused === 0 ? last : focused - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabRefs.current[next]?.focus({ preventScroll: true });
    goTo(next, "instant");
  }

  return (
    <div ref={trackRef} className="order-track">
      <div ref={stageRef} className="order-stage">
        <div aria-hidden className="order-rooms">
          {SCENES.map((item, index) => (
            <div
              key={item.tab}
              className={cn(
                "bg-[#1C211E]",
                `is-${index + 1}`,
                index > 0 && `order-anim order-room-${index + 1}`,
              )}
            >
              <Backdrop index={index} />
            </div>
          ))}
        </div>

        {SCENES.map((item, index) => (
          <div
            key={item.tab}
            className={cn("order-scene order-anim", `is-${index + 1}`)}
            style={scene(index)}
          >
            <div aria-hidden className="order-scene-photo">
              <Backdrop index={index} />
            </div>
            <div className="order-scene-grid mx-auto w-full max-w-7xl px-5 sm:px-8">
              <div className="order-copy order-anim">
                <h3 className="type-title">{item.title}</h3>
                <p className="mt-3 max-w-[34ch]">{item.caption}</p>
              </div>
              {/* A finished copy of the ticket for the stacked layout and screen readers. */}
              <div className="order-ticket order-snap">
                <TicketHead
                  hidden={index > 0}
                  className={index === 0 ? "is-torn" : undefined}
                />
                {STRIPS.slice(0, index).map((strip, i) => (
                  <TicketStrip
                    key={strip.title}
                    index={i}
                    hidden={i < index - 1}
                    className={i === index - 1 ? "is-new is-torn" : undefined}
                  />
                ))}
              </div>
              <div className="order-aside order-anim">
                <div className="rounded-xl border border-(--border-subtle) bg-(--surface) p-5 text-(--text-primary)">
                  {item.aside}
                </div>
              </div>
            </div>
          </div>
        ))}

        <div aria-hidden className="order-ticket order-live">
          <TicketHead />
          <TicketStrip index={0} className="order-anim order-print-1" />
          <TicketStrip index={1} className="order-anim order-print-2" />
          <TicketStrip index={2} className="order-anim order-print-3 is-torn" />
        </div>

        <nav
          aria-label="Follow the order"
          className="order-nav"
          onKeyDown={handleKeyDown}
        >
          {SCENES.map((item, index) => (
            <button
              key={item.tab}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              aria-current={current === index ? "step" : undefined}
              onClick={(event: MouseEvent) =>
                // A click made with the keyboard has no detail count.
                goTo(index, event.detail ? "smooth" : "instant")
              }
            >
              {item.tab}
            </button>
          ))}
          {/* The marker carries its own light labels, so text stays readable as it slides. */}
          <span aria-hidden className="order-marker order-anim">
            <span className="order-marker-labels order-anim">
              {SCENES.map((item) => (
                <span key={item.tab}>{item.tab}</span>
              ))}
            </span>
          </span>
        </nav>
      </div>
    </div>
  );
}
