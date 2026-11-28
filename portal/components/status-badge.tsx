import { BellRing, Check, PhoneMissed, Sparkles, X } from "lucide-react";
import { REMINDER_LABEL, SOURCE_LABEL, STATUS_LABEL, type ReminderStatus, type Source, type Status } from "@/lib/appointments";
import { cn } from "@/lib/utils";

const base = "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset";

const STATUS_STYLE: Record<Status, string> = {
  booked: "bg-blue-50 text-blue-700 ring-blue-600/20",
  confirmed: "bg-teal-50 text-teal-800 ring-teal-600/25",
  arrived: "bg-amber-50 text-amber-800 ring-amber-600/25",
  in_consultation: "bg-violet-50 text-violet-700 ring-violet-600/20",
  completed: "bg-green-50 text-green-700 ring-green-600/20",
  no_show: "bg-red-50 text-red-700 ring-red-600/20",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-500/20",
  rescheduled: "bg-transparent text-slate-600 ring-slate-400/60",
};

const DOT: Record<Status, string> = {
  booked: "bg-blue-500", confirmed: "bg-teal-600", arrived: "bg-amber-500", in_consultation: "bg-violet-500",
  completed: "bg-green-600", no_show: "bg-red-500", cancelled: "bg-slate-400", rescheduled: "bg-slate-400",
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
      <span className={cn(base, "bg-white text-teal-800 ring-teal-600/50", className)}>
        <Sparkles className="size-3" aria-hidden /> AI
        <span className="sr-only"> (booked by Asha)</span>
      </span>
    );
  }
  return <span className={cn(base, "bg-slate-50 text-slate-700 ring-slate-400/30", className)}>{SOURCE_LABEL[source]}</span>;
}

const REMINDER_STYLE: Partial<Record<ReminderStatus, { cls: string; icon: React.ElementType }>> = {
  confirmed: { cls: "text-teal-700", icon: Check },
  declined: { cls: "text-red-700", icon: X },
  no_answer: { cls: "text-amber-700", icon: PhoneMissed },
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
