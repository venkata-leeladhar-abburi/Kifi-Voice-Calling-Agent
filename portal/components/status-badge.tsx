import { BellRing, Check, PhoneMissed, Sparkles, X } from "lucide-react";
import { REMINDER_LABEL, SOURCE_LABEL, STATUS_LABEL, type ReminderStatus, type Source, type Status } from "@/lib/appointments";
import { cn } from "@/lib/utils";

// Tinted pills with a dot, the same chip language as the dashboard's doctor badges.
const base = "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap";

const STATUS_STYLE: Record<Status, string> = {
  booked: "bg-[#e3eeee] text-[#2a5654]",
  confirmed: "bg-[#e6efdb] text-[#3a5826]",
  arrived: "bg-[#f6ecc8] text-[#644d0f]",
  in_consultation: "bg-[#f0e1f1] text-[#633a69]",
  completed: "bg-[#dcead0] text-[#2c5519]",
  no_show: "bg-[#fae3e1] text-[#9a2d27]",
  cancelled: "bg-[#ececea] text-[#585a55]",
  rescheduled: "bg-transparent text-[#585a55] ring-1 ring-inset ring-[#c9cac5]",
};

const DOT: Record<Status, string> = {
  booked: "bg-[#3b8f8a]", confirmed: "bg-[#6b9a46]", arrived: "bg-[#d7a91f]", in_consultation: "bg-[#a868af]",
  completed: "bg-[#4f8a2e]", no_show: "bg-[#e5484d]", cancelled: "bg-[#9a9c97]", rescheduled: "bg-[#9a9c97]",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn(base, STATUS_STYLE[status], className)}>
      <span className={cn("size-1.5 rounded-full", DOT[status])} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function SourceBadge({ source, className }: { source: Source; className?: string }) {
  if (source === "voice_agent") {
    return (
      <span className={cn(base, "bg-[var(--forest)] text-white", className)}>
        <Sparkles className="size-3" aria-hidden /> Asha
        <span className="sr-only"> (booked by the AI receptionist)</span>
      </span>
    );
  }
  return <span className={cn(base, "bg-[var(--tile)] text-[#4a4c48]", className)}>{SOURCE_LABEL[source]}</span>;
}

const REMINDER_STYLE: Partial<Record<ReminderStatus, { cls: string; icon: React.ElementType }>> = {
  confirmed: { cls: "text-[#3a5826]", icon: Check },
  declined: { cls: "text-[#9a2d27]", icon: X },
  no_answer: { cls: "text-[#7a5a0c]", icon: PhoneMissed },
  pending: { cls: "text-muted-foreground", icon: BellRing },
};

/** Small inline reminder state. Hidden when no reminder applies. */
export function ReminderBadge({ status, className }: { status: ReminderStatus; className?: string }) {
  const s = REMINDER_STYLE[status];
  if (!s) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs whitespace-nowrap", s.cls, className)}>
      <s.icon className="size-3.5" aria-hidden />
      {REMINDER_LABEL[status]}
    </span>
  );
}
