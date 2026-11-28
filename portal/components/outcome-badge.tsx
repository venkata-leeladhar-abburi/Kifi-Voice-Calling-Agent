import { Siren } from "lucide-react";
import { OUTCOME_LABEL, OUTCOME_STYLE } from "@/lib/calls";
import { cn } from "@/lib/utils";

export function OutcomeBadge({ outcome }: { outcome: string | null }) {
  const o = outcome ?? "unknown";
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", OUTCOME_STYLE[o] ?? "bg-slate-50 text-slate-600 ring-slate-400/30")}>
      {o === "emergency" ? <Siren className="size-3" aria-hidden /> : null}
      {OUTCOME_LABEL[o] ?? o.replace(/_/g, " ")}
    </span>
  );
}
