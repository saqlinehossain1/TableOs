"use client";

import { QrCode } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import kitchenPhoto from "@/assets/landing/kitchen.jpg";
import platePhoto from "@/assets/landing/plate.jpg";
import tablePhoto from "@/assets/landing/table.jpg";
import { cn } from "@/lib/utils";

const SCENES: { src: StaticImageData; alt: string; control: string }[] = [
  {
    src: tablePhoto,
    alt: "Round café tables and wooden chairs in afternoon light",
    control: "Show the tables",
  },
  {
    src: kitchenPhoto,
    alt: "A cook working at a restaurant kitchen counter",
    control: "Show the kitchen",
  },
  {
    src: platePhoto,
    alt: "Chefs plating a row of dishes",
    control: "Show the plated food",
  },
];

const NAV_LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
];

// Marks the first visit of a session. If this never runs, no preloader appears.
const INTRO_SCRIPT = `(function(){try{if(!sessionStorage.getItem('tableos-intro')){sessionStorage.setItem('tableos-intro','1');document.documentElement.classList.add('intro');}}catch(e){}})();`;

const step = (ms: number) => ({ "--step": `${ms}ms` }) as CSSProperties;

export function LandingLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#2F5D46] text-[#F6F5F1]">
        <QrCode aria-hidden className="h-5 w-5" />
      </span>
      <span className="font-display">TableOS</span>
    </span>
  );
}

function LandingHeader({ dashboardHref }: { dashboardHref: string | null }) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menuRef.current) menuRef.current.open = false;
  }

  return (
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Link href="/" className="inline-flex min-h-11 items-center rounded-lg">
        <LandingLogo />
      </Link>

      <div className="type-small flex items-center gap-5 font-medium md:gap-8">
        <nav aria-label="Primary" className="hidden gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <Link
          href={dashboardHref ?? "/login"}
          className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline"
        >
          {dashboardHref ? "Open dashboard" : "Sign in"}
        </Link>

        <details
          ref={menuRef}
          className="relative md:hidden"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            closeMenu();
            menuRef.current?.querySelector("summary")?.focus();
          }}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-current/40 px-4 [&::-webkit-details-marker]:hidden">
            Menu
          </summary>
          <nav
            aria-label="Menu"
            className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-(--border-subtle) bg-(--surface) p-2 text-(--text-primary)"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-(--surface-low)"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function LandingHero({
  dashboardHref,
}: {
  dashboardHref: string | null;
}) {
  const [selected, setSelected] = useState(0);
  const [requested, setRequested] = useState([true, false, false]);
  const [loaded, setLoaded] = useState([true, false, false]);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    // Not cleared on unmount, so a quick exit cannot replay the preloader later.
    window.setTimeout(
      () => document.documentElement.classList.remove("intro"),
      1600,
    );
  }, []);

  function selectScene(index: number) {
    setSelected(index);
    setRequested((prev) => prev.map((value, i) => value || i === index));
    if (loaded[index]) setShown(index);
  }

  // The current photo stays up until the next one has really arrived.
  function handleLoad(index: number) {
    setLoaded((prev) => prev.map((value, i) => value || i === index));
    if (selected === index) setShown(index);
  }

  function handleError(index: number) {
    if (index === 0 && shown === 0) return;
    setRequested((prev) => prev.map((value, i) => (i === index ? false : value)));
    if (selected === index) setSelected(shown);
  }

  return (
    <section
      id="hero"
      className="on-photo relative isolate flex min-h-svh flex-col bg-[#1C211E] text-[#F6F5F1]"
    >
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <div
        aria-hidden
        className="hero-preloader type-title pointer-events-none fixed inset-0 z-50 place-items-center bg-[#1C211E]"
      >
        TableOS
      </div>

      <div className="absolute inset-0 -z-10 overflow-hidden">
        {SCENES.map((scene, index) =>
          requested[index] ? (
            <Image
              key={scene.control}
              src={scene.src}
              alt={shown === index ? scene.alt : ""}
              fill
              sizes="100vw"
              priority={index === 0}
              loading={index === 0 ? undefined : "eager"}
              onLoad={() => handleLoad(index)}
              onError={() => handleError(index)}
              className={cn(
                "hero-photo object-cover",
                shown === index && "is-shown",
              )}
            />
          ) : null,
        )}
        <div className="hero-shade absolute inset-0" />
      </div>

      <LandingHeader dashboardHref={dashboardHref} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-12 px-5 pb-8 pt-8 sm:px-8 sm:pb-12 md:pt-[6vh]">
        <h1 className="type-display">
          <span className="hero-reveal block" style={step(0)}>
            From the table
          </span>{" "}
          <span className="hero-reveal block" style={step(90)}>
            to the kitchen.
          </span>
        </h1>

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="hero-reveal max-w-[34ch]" style={step(170)}>
              Guests order by scanning a QR code, your waiter confirms, and the
              kitchen gets the ticket.
            </p>
            <div className="hero-reveal mt-6" style={step(230)}>
              <Link
                href={dashboardHref ?? "/register"}
                className="landing-button is-light w-full sm:w-auto"
              >
                {dashboardHref ? "Open dashboard" : "Start free trial"}
              </Link>
            </div>
          </div>

          <div
            role="group"
            aria-label="Background photo"
            className="hero-reveal is-quiet flex gap-2"
            style={step(270)}
          >
            {SCENES.map((scene, index) => (
              <button
                key={scene.control}
                type="button"
                aria-label={scene.control}
                aria-pressed={selected === index}
                onClick={() => selectScene(index)}
                className={cn(
                  "relative h-13 w-19 cursor-pointer overflow-hidden rounded-lg border-2 transition-[border-color,opacity] duration-150",
                  selected === index
                    ? "border-[#F6F5F1]"
                    : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                <Image
                  src={scene.src}
                  alt=""
                  fill
                  sizes="76px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
