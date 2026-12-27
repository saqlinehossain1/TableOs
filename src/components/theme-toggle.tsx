"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const THEME_STORAGE_KEY = "tableos-theme";

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        nextDark ? "dark" : "light",
      );
    } catch {
      // Ignore storage errors in private browsing.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#E1DED4] bg-[#FBFAF7] text-[#1C211E] transition duration-150 hover:border-[#2F5D46]/50 hover:bg-[#EDEBE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D46]/40 dark:border-[#2B322D] dark:bg-[#1A1E1B] dark:text-[#F2F0EA] dark:hover:border-[#78B997]/50 dark:hover:bg-[#222723]",
        className,
      )}
    >
      {mounted && dark ? (
        <Sun className="h-4 w-4 text-amber-300" />
      ) : (
        <Moon className="h-4 w-4 text-[#5F665E]" />
      )}
    </button>
  );
}
