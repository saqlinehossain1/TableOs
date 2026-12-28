"use client";

import { ChefHat, Languages, Menu, Store, Users, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet } from "@/components/ui/app-kit";
import { playAlertChime } from "@/lib/sound-alerts";
import { STAFF_COPY, type StaffLang } from "@/lib/staff-copy";

const LANG_KEY = "tableos-staff-lang";
const SOUND_KEY = "tableos-staff-sound";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing: the choice lasts until the page closes.
  }
}

/** Language and alert sound, remembered on this device. */
export function useStaffPrefs(chime: "waiter" | "kitchen") {
  const [lang, setLang] = useState<StaffLang>("en");
  const [sound, setSound] = useState(true);

  useEffect(() => {
    if (read(LANG_KEY) === "bn") setLang("bn");
    if (read(SOUND_KEY) === "off") setSound(false);
  }, []);

  return {
    lang,
    sound,
    switchLang() {
      const next = lang === "en" ? "bn" : "en";
      setLang(next);
      save(LANG_KEY, next);
    },
    toggleSound() {
      setSound(!sound);
      save(SOUND_KEY, sound ? "off" : "on");
      if (!sound) playAlertChime(chime);
    },
  };
}

export function StaffHeader({
  screen,
  restaurant,
  staff,
  prefs,
}: {
  screen: "waiter" | "kitchen";
  restaurant: { name: string; accentColor: string; logoUrl?: string | null };
  staff: { name: string; role: "OWNER" | "MANAGER" | "WAITER" | "KITCHEN" };
  prefs: ReturnType<typeof useStaffPrefs>;
}) {
  const [open, setOpen] = useState(false);
  const { lang, sound } = prefs;
  const t = STAFF_COPY[lang];
  const canSwitch = staff.role === "OWNER" || staff.role === "MANAGER";
  const OtherIcon = screen === "waiter" ? ChefHat : Users;

  return (
    <header className="mx-auto flex max-w-7xl items-center gap-2 px-4 pt-3 lg:px-6">
      {restaurant.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={restaurant.logoUrl}
          alt=""
          className="h-10 w-10 shrink-0 rounded-[10px] object-contain"
        />
      ) : null}
      <p className="min-w-0 flex-1 font-semibold leading-tight">
        {restaurant.name}
      </p>
      <button
        type="button"
        onClick={prefs.toggleSound}
        aria-label={sound ? t.soundOn : t.soundOff}
        aria-pressed={sound}
        title={sound ? t.soundOn : t.soundOff}
        className="ui-button is-icon"
      >
        {sound ? (
          <Volume2 aria-hidden className="h-5 w-5" />
        ) : (
          <VolumeX aria-hidden className="h-5 w-5 text-(--danger-text)" />
        )}
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.menu}
        title={t.menu}
        className="ui-button is-icon"
      >
        <Menu aria-hidden className="h-5 w-5" />
      </button>

      {open && (
        <Sheet title={t.menu} closeLabel={t.close} onClose={() => setOpen(false)}>
          <p>{staff.name}</p>
          <p className="type-small text-(--text-muted)">{t.roles[staff.role]}</p>
          <LangAndTheme prefs={prefs} />
          <div className="mt-5 space-y-3 border-t border-(--border-subtle) pt-5">
            {canSwitch && (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href={screen === "waiter" ? "/kitchen" : "/staff"}
                  className="ui-button"
                >
                  <OtherIcon aria-hidden className="h-5 w-5" />
                  {screen === "waiter" ? t.kitchenScreen : t.waiterScreen}
                </Link>
                <Link href="/admin" className="ui-button">
                  <Store aria-hidden className="h-5 w-5" />
                  {t.adminScreen}
                </Link>
              </div>
            )}
            <LogoutButton
              redirectTo="/staff-login"
              baseClassName="ui-button w-full"
              label={t.signOut}
              busyLabel={t.signingOut}
              failedLabel={t.signOutFailed}
            />
          </div>
        </Sheet>
      )}
    </header>
  );
}

export function LangAndTheme({
  prefs: { lang, switchLang },
}: {
  prefs: ReturnType<typeof useStaffPrefs>;
}) {
  const t = STAFF_COPY[lang];
  return (
    <div className="mt-5 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <span>{t.language}</span>
        <button
          type="button"
          onClick={switchLang}
          lang={lang === "en" ? "bn" : "en"}
          className="ui-button"
        >
          <Languages aria-hidden className="h-5 w-5" />
          {t.otherLang}
        </button>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span>{t.theme}</span>
        <ThemeToggle className="h-12 w-12 shrink-0 border-(--border-control)" />
      </div>
    </div>
  );
}
