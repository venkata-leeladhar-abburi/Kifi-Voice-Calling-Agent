"use client";

import { Download } from "lucide-react";
import { useUrlParams } from "@/components/use-url-params";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays } from "@/lib/time";
import { cn } from "@/lib/utils";

export function ReportRange({ from, to, today }: { from: string; to: string; today: string }) {
  const { set } = useUrlParams();
  const monthStart = `${today.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(monthStart, -1);
  const lastMonthStart = `${lastMonthEnd.slice(0, 7)}-01`;
  const presets = [
    { label: "Last 7 days", from: addDays(today, -6), to: today },
    { label: "Last 30 days", from: addDays(today, -29), to: today },
    { label: "This month", from: monthStart, to: today },
    { label: "Last month", from: lastMonthStart, to: lastMonthEnd },
    { label: "Last 90 days", from: addDays(today, -89), to: today },
  ];
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Date range">
        {presets.map((p) => {
          const active = p.from === from && p.to === to;
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={active}
              onClick={() => set({ from: p.from, to: p.to })}
              className={cn(
                "h-10 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                active ? "border-primary bg-accent font-medium text-accent-foreground" : "bg-card hover:bg-secondary",
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-end gap-2">
        <div className="grid gap-1">
          <Label htmlFor="rfrom" className="text-xs text-muted-foreground">From</Label>
          <Input id="rfrom" type="date" value={from} max={to} onChange={(e) => e.target.value && set({ from: e.target.value })} className="w-40 tabular-nums" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="rto" className="text-xs text-muted-foreground">To</Label>
          <Input id="rto" type="date" value={to} min={from} onChange={(e) => e.target.value && set({ to: e.target.value })} className="w-40 tabular-nums" />
        </div>
      </div>
      <Button variant="outline" asChild className="ml-auto">
        <a href={`/api/export/report?from=${from}&to=${to}`} download><Download /> Excel</a>
      </Button>
    </div>
  );
}
