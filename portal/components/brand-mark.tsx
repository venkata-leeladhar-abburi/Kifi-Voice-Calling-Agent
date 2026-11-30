import { Cross } from "lucide-react";
import { cn } from "@/lib/utils";

/** The sage tile with a white cross, as in the top bar. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sage)] text-white", className)}
    >
      <Cross className="size-5 fill-white" strokeWidth={0} />
    </span>
  );
}
