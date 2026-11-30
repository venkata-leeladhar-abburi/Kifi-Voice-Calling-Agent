import { Siren } from "lucide-react";
import { OUTCOME_LABEL, OUTCOME_STYLE } from "@/lib/calls";
import { cn } from "@/lib/utils";

export function OutcomeBadge({ outcome }: { outcome: string | null }) {
  const o = outcome ?? "unknown";
  return (
    <span className={cn("inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-medium whitespace-nowrap ring-1 ring-inset", OUTCOME_STYLE[o] ?? "bg-[#ececea] text-[#585a55] ring-transparent")}>
      {o === "emergency" ? <Siren className="size-3" aria-hidden /> : null}
      {OUTCOME_LABEL[o] ?? o.replace(/_/g, " ")}
    </span>
  );
}
