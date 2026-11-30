"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Combobox } from "@/components/combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays } from "@/lib/time";
import { cn } from "@/lib/utils";

export function ScheduleControls({
  date, today, view, dept, departments,
}: { date: string; today: string; view: "day" | "week"; dept: string; departments: { code: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function go(patch: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }
  const step = view === "week" ? 7 : 1;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <div className="w-full sm:w-64">
        <Combobox
          value={dept}
          onChange={(v) => go({ dept: v })}
          options={departments.map((d) => ({ value: d.code, label: d.name, keywords: [d.code] }))}
          searchPlaceholder="Department"
        />
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none">
        <Button variant="outline" size="icon" aria-label={view === "week" ? "Previous week" : "Previous day"} onClick={() => go({ date: addDays(date, -step) })}>
          <ChevronLeft />
        </Button>
        <label className="sr-only" htmlFor="sched-date">Date</label>
        <Input id="sched-date" type="date" value={date} onChange={(e) => e.target.value && go({ date: e.target.value })} className="w-full min-w-0 tabular-nums sm:w-40" />
        <Button variant="outline" size="icon" aria-label={view === "week" ? "Next week" : "Next day"} onClick={() => go({ date: addDays(date, step) })}>
          <ChevronRight />
        </Button>
        {date !== today ? <Button variant="ghost" onClick={() => go({ date: today })}>Today</Button> : null}
      </div>
      <div className="ml-auto inline-flex rounded-full bg-white p-1" role="group" aria-label="View">
        {(["day", "week"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => go({ view: v })}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              view === v ? "bg-[var(--forest)] text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v === "day" ? "Day" : "Week"}
          </button>
        ))}
      </div>
    </div>
  );
}
