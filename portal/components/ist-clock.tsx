"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { formatDayIST, formatTimeIST } from "@/lib/time";

/** Live clock in India time. Renders after mount so server and browser HTML match. */
export function IstClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex" aria-label="Current time in India">
      <Clock className="size-4" />
      <span className="whitespace-nowrap tabular-nums" suppressHydrationWarning>
        {now ? (
          <>
            <span className="text-foreground">{formatTimeIST(now)}</span><span className="hidden xl:inline"> · {formatDayIST(now)}</span>
          </>
        ) : (
          <span className="inline-block h-4 w-28 animate-pulse rounded bg-muted align-middle" />
        )}
      </span>
      <span className="rounded border px-1 text-[10px] font-semibold tracking-wide">IST</span>
    </div>
  );
}
