"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, CalendarCheck2, Clock3, MessageSquareText, PhoneIncoming, PhoneOutgoing, UserRound, X } from "lucide-react";
import { OutcomeBadge } from "@/components/outcome-badge";
import { RecordingPlayer } from "@/components/recording-player";
import { TranscriptView } from "@/components/transcript-view";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { duration, type Call } from "@/lib/calls";
import { formatPhone } from "@/lib/phone";
import { formatStampIST } from "@/lib/time";

/** The full call view. Opens when the address has ?call=<id>; closing removes it and keeps the other filters. */
export function CallDrawer({ call, showRaw }: { call: Call | null; showRaw: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const close = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("call");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const turns = call?.transcript ? call.transcript.split(/\r?\n/).filter((l) => l.trim()).length : 0;
  const Direction = call?.direction === "outbound" ? PhoneOutgoing : PhoneIncoming;

  return (
    <Sheet open={!!call} onOpenChange={(o) => !o && close()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 overflow-hidden overscroll-contain border-l-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[min(1120px,94vw)]"
      >
        {call ? (
          <div className="flex h-full min-h-0 flex-col">
            {/* Header in the Asha surface */}
            <header className="asha-surface relative shrink-0 px-6 pt-6 pb-5 text-white sm:px-8">
              <button
                type="button"
                onClick={close}
                className="absolute top-5 right-5 inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
                aria-label="Close call details"
              >
                <X className="size-5" />
              </button>
              <p className="flex items-center gap-2 text-sm text-white/80">
                <Direction className="size-4" aria-hidden />
                {call.direction === "outbound" ? "Outgoing call by Asha" : "Incoming call answered by Asha"}
              </p>
              <SheetTitle className="mt-2 pr-14 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-white sm:text-[34px]">
                {call.phone ? formatPhone(call.phone) : "Unknown number"}
              </SheetTitle>
              <SheetDescription asChild>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white">
                  <OutcomeBadge outcome={call.outcome} />
                  <Chip icon={Clock3}>{call.started_at ? formatStampIST(call.started_at) : "Time unknown"}</Chip>
                  <Chip icon={MessageSquareText}>{duration(call.duration_seconds)} long</Chip>
                  {call.agent_name ? <Chip icon={UserRound}>{call.agent_name}</Chip> : null}
                </div>
              </SheetDescription>
            </header>

            {/* Body: details on the left, the conversation on the right */}
            <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:overflow-hidden">
              <div className="grid content-start gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
                <section className="rounded-[20px] bg-card p-5" aria-labelledby="call-summary">
                  <h3 id="call-summary" className="text-lg font-semibold">Summary</h3>
                  <p className="mt-2 text-base leading-relaxed text-foreground/85">{call.summary || "No summary for this call."}</p>
                </section>

                {call.appointments ? (
                  <Link
                    href={`/appointments/${call.appointments.id}`}
                    className="group flex items-center gap-4 rounded-[20px] bg-card p-5 transition-colors hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                      <CalendarCheck2 className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-muted-foreground">Booking made on this call</span>
                      <span className="block font-mono text-lg font-semibold">{call.appointments.booking_code}</span>
                    </span>
                    <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" aria-hidden />
                  </Link>
                ) : null}

                {call.outcome !== "not_connected" ? (
                  <div className="rounded-[20px] bg-card p-5">
                    <RecordingPlayer key={call.id} callId={call.id} />
                  </div>
                ) : null}

                <section className="rounded-[20px] bg-card p-5" aria-labelledby="call-facts">
                  <h3 id="call-facts" className="text-lg font-semibold">Call details</h3>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                    <Fact label="Direction" value={call.direction === "outbound" ? "Outgoing" : call.direction === "inbound" ? "Incoming" : "Unknown"} />
                    <Fact label="Length" value={duration(call.duration_seconds)} />
                    <Fact label="Started" value={call.started_at ? formatStampIST(call.started_at) : "—"} />
                    <Fact label="Ended" value={call.ended_at ? formatStampIST(call.ended_at) : "—"} />
                  </dl>
                </section>

                {showRaw && call.raw ? (
                  <details className="rounded-[20px] bg-card">
                    <summary className="cursor-pointer px-5 py-4 text-sm font-medium">Raw webhook data (admin)</summary>
                    <pre className="max-h-96 overflow-auto border-t p-5 text-xs leading-relaxed">{JSON.stringify(call.raw, null, 2)}</pre>
                  </details>
                ) : null}
              </div>

              <section className="flex min-h-[420px] flex-col rounded-[20px] bg-card lg:min-h-0" aria-labelledby="call-transcript">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                  <h3 id="call-transcript" className="text-lg font-semibold">
                    Transcript {turns ? <span className="ml-1 text-sm font-normal text-muted-foreground tabular">{turns} turns</span> : null}
                  </h3>
                  <span className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-white ring-1 ring-[#c9cac5]" aria-hidden /> Asha</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--forest)]" aria-hidden /> Caller</span>
                  </span>
                </div>
                <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto bg-[var(--tile)] p-5">
                  {call.transcript ? <TranscriptView text={call.transcript} /> : <p className="text-base text-muted-foreground">No transcript for this call.</p>}
                </div>
              </section>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function Chip({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-medium ring-1 ring-white/20 tabular">
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium tabular">{value}</dd>
    </div>
  );
}
