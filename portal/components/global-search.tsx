"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

/** Search by booking code, phone or patient name. Press "/" anywhere to jump here. */
export function GlobalSearch() {
  const ref = useRef<HTMLInputElement>(null);
  const params = useSearchParams();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      e.preventDefault();
      ref.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form action="/appointments" role="search" className="relative w-full max-w-md">
      <label htmlFor="global-search" className="sr-only">Search appointments</label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={ref}
        id="global-search"
        name="q"
        type="search"
        defaultValue={params.get("q") ?? ""}
        placeholder="Booking code, phone or patient name"
        autoComplete="off"
        className="h-10 w-full rounded-lg border border-input bg-card pr-10 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground sm:block">
        /
      </kbd>
    </form>
  );
}
