import { cn } from "@/lib/utils";

type Tone = "default" | "asha" | "alert" | "warn" | "good";

const SURFACE: Record<Tone, string> = {
  default: "bg-card text-foreground",
  asha: "asha-surface text-white",
  alert: "bg-[#fae3e1] text-[#7f2520]",
  warn: "bg-[#f6ecc8] text-[#523f0c]",
  good: "bg-[#e6efdb] text-[#2e4720]",
};
const ICON: Record<Tone, string> = {
  default: "bg-[var(--tile)] text-foreground/80",
  asha: "bg-white/15 text-white ring-1 ring-white/25",
  alert: "bg-white/70",
  warn: "bg-white/70",
  good: "bg-white/70",
};
const NOTE: Record<Tone, string> = {
  default: "text-muted-foreground",
  asha: "text-white/80",
  alert: "opacity-80",
  warn: "opacity-80",
  good: "opacity-80",
};

/** A dashboard stat: label and icon on top, a large number, one quiet line under it. */
export function StatTile({
  label, value, note, icon: Icon, tone = "default", className,
}: { label: string; value: React.ReactNode; note?: React.ReactNode; icon: React.ElementType; tone?: Tone; className?: string }) {
  return (
    <div className={cn("flex min-h-[150px] flex-col justify-between gap-5 rounded-[20px] p-5", SURFACE[tone], className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-base leading-snug font-semibold">{label}</p>
        <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-full", ICON[tone])}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </div>
      <div>
        <p className="text-[40px] leading-none font-medium tracking-[-0.03em] tabular">{value}</p>
        {note ? <p className={cn("mt-2 text-sm", NOTE[tone])}>{note}</p> : null}
      </div>
    </div>
  );
}
