"use client";

import { FilterX } from "lucide-react";
import { useUrlParams } from "@/components/use-url-params";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OUTCOMES, OUTCOME_LABEL } from "@/lib/calls";
import { cn } from "@/lib/utils";

export function CallFilters({ from, to }: { from: string; to: string }) {
  const { params, set, clear } = useUrlParams();
  const outcome = params.get("outcome") ?? "all";
  const any = ["from", "to", "outcome"].some((k) => params.has(k));
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-[20px] bg-card p-4">
      <div className="grid min-w-0 flex-1 gap-1 sm:flex-none">
        <Label htmlFor="cfrom" className="text-xs text-muted-foreground">From</Label>
        <Input id="cfrom" type="date" value={from} onChange={(e) => e.target.value && set({ from: e.target.value })} className="w-full tabular-nums sm:w-40" />
      </div>
      <div className="grid min-w-0 flex-1 gap-1 sm:flex-none">
        <Label htmlFor="cto" className="text-xs text-muted-foreground">To</Label>
        <Input id="cto" type="date" value={to} onChange={(e) => e.target.value && set({ to: e.target.value })} className="w-full tabular-nums sm:w-40" />
      </div>
      <div className="grid w-full gap-1 sm:w-auto">
        <Label htmlFor="coutcome" className="text-xs text-muted-foreground">Outcome</Label>
        <Select value={outcome} onValueChange={(v) => set({ outcome: v })}>
          <SelectTrigger id="coutcome" className={cn("h-11 w-full bg-card sm:w-auto sm:min-w-44", outcome !== "all" && "border-primary/50 bg-accent")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All outcomes</SelectItem>
            {OUTCOMES.map((o) => <SelectItem key={o} value={o}>{OUTCOME_LABEL[o]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {any ? <Button variant="ghost" onClick={clear}><FilterX /> Clear</Button> : null}
    </div>
  );
}
