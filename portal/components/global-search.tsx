"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Search by booking code, phone or patient name. Press "/" anywhere to jump here. */
export function GlobalSearch({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const params = useSearchParams();

  useEffect(() => {
    // Only the visible search box listens for "/" (the menu has its own copy).
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (!ref.current || ref.current.offsetParent === null) return;
      e.preventDefault();
      ref.current.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const id = compact ? "global-search-bar" : "global-search";
  return (
    <form action="/appointments" role="search" className="relative w-full">
      <label htmlFor={id} className="sr-only">Search appointments</label>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        ref={ref}
        id={id}
        name="q"
        type="search"
        defaultValue={params.get("q") ?? ""}
        placeholder={compact ? "Search code, phone, name…" : "Booking code, phone or patient name…"}
        autoComplete="off"
        spellCheck={false}
        className={cn(
          "h-11 w-full rounded-[12px] bg-white pr-10 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/35",
          compact ? "border-0" : "border border-input",
        )}
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md bg-[var(--tile)] px-1.5 text-xs font-medium text-muted-foreground sm:block">
        /
      </kbd>
    </form>
  );
}
