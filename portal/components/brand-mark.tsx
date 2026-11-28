import { HeartPulse } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground", className)}
    >
      <HeartPulse className="size-5" strokeWidth={2.25} />
    </span>
  );
}
