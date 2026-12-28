"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import kitchenPhoto from "@/assets/landing/kitchen.jpg";
import platePhoto from "@/assets/landing/plate.jpg";
import tablePhoto from "@/assets/landing/table.jpg";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const SCENES: { src: StaticImageData; alt: string; control: string }[] = [
  {
    src: platePhoto,
    alt: "Chefs plating a row of dishes",
    control: "Show the plated food",
  },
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
];

const NAV_LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#contact", label: "Contact" },
];

// Marks the first visit of a session. If this never runs, no preloader appears.
const INTRO_SCRIPT = `(function(){try{if(!sessionStorage.getItem('tableos-intro')){sessionStorage.setItem('tableos-intro','1');document.documentElement.classList.add('intro');}}catch(e){}})();`;

const step = (ms: number) => ({ "--step": `${ms}ms` }) as CSSProperties;

function LandingHeader({ dashboardHref }: { dashboardHref: string | null }) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menuRef.current) menuRef.current.open = false;
  }

  return (
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Link href="/" className="inline-flex min-h-11 items-center rounded-lg">
        <BrandLogo />
      </Link>

      <div className="type-small flex items-center gap-1 font-medium sm:gap-3">
        <nav aria-label="Primary" className="hidden gap-8 md:mr-5 md:flex">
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

        <ThemeToggle className="h-11 w-11 shrink-0 border-transparent bg-transparent text-[#F6F5F1] hover:border-transparent hover:bg-white/15 dark:border-transparent dark:bg-transparent dark:text-[#F6F5F1] dark:hover:border-transparent dark:hover:bg-white/15" />

        <details
          ref={menuRef}
          className="relative md:hidden"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            closeMenu();
            menuRef.current?.querySelector("summary")?.focus();
          }}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-current/40 px-3 [&::-webkit-details-marker]:hidden">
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
    setRequested((prev) =>
      prev.map((value, i) => (i === index ? false : value)),
    );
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
        <div className="hero-exit-photo absolute inset-x-0 top-0 h-[64%] lg:h-full">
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
                  "hero-photo object-cover object-[62%_50%]",
                  shown === index && "is-shown",
                )}
              />
            ) : null,
          )}
        </div>
        <div className="hero-shade absolute inset-0" />
        <div
          className={cn(
            "hero-shade-more absolute inset-0",
            shown !== 0 && "is-shown",
          )}
        />
        <div className="hero-night absolute inset-0" />
        <div className="hero-exit-dark absolute inset-0 z-4 bg-[#0E1410] opacity-0" />
      </div>

      <LandingHeader dashboardHref={dashboardHref} />

      {/* One group: the promise, what it means and the way in, close together. */}
      <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-6 pt-8 sm:px-8 sm:pb-10 lg:justify-center lg:pb-[8vh]">
        <h1 className="hero-exit-title type-display">
          <span className="hero-reveal sm:block" style={step(0)}>
            From the table
          </span>{" "}
          <span className="hero-reveal sm:block" style={step(90)}>
            to the kitchen.
          </span>
        </h1>
        <p className="hero-reveal mt-4 max-w-[38ch] lg:mt-7" style={step(170)}>
          Guests order by scanning a QR code, your waiter confirms, and the
          kitchen gets the ticket.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-6 lg:mt-8">
          <Link
            href={dashboardHref ?? "/register"}
            className="hero-reveal landing-button is-light max-sm:flex-1 max-sm:px-4"
            style={step(230)}
          >
            {dashboardHref ? "Open dashboard" : "Start free trial"}
          </Link>

          <div
            role="group"
            aria-label="Background photo"
            className="hero-reveal is-quiet flex gap-2 sm:ml-auto lg:absolute lg:bottom-8 lg:right-8"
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
                  "relative h-13 w-11 cursor-pointer sm:w-19 overflow-hidden rounded-lg border-2 transition-[border-color,opacity] duration-150",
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
