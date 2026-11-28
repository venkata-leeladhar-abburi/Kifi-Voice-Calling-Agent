"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { OutcomeBadge } from "@/components/outcome-badge";
import { RecordingPlayer } from "@/components/recording-player";
import { TranscriptView } from "@/components/transcript-view";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { duration, type Call } from "@/lib/calls";
import { formatPhone } from "@/lib/phone";
import { formatStampIST } from "@/lib/time";

/** Opens when the address has ?call=<id>. Closing removes it, keeping the other filters. */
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

  return (
    <Sheet open={!!call} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {call ? (
          <>
            <SheetHeader className="border-b">
              <SheetTitle className="flex flex-wrap items-center gap-2">
                Call {call.direction === "outbound" ? "to" : "from"} {call.phone ? formatPhone(call.phone) : "unknown number"}
              </SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-2">
                <OutcomeBadge outcome={call.outcome} />
                <span className="tabular-nums">{call.started_at ? formatStampIST(call.started_at) : ""} · {duration(call.duration_seconds)}</span>
                {call.agent_name ? <span>· {call.agent_name}</span> : null}
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-6 p-4">
              {call.appointments ? (
                <Link href={`/appointments/${call.appointments.id}`} className="flex items-center justify-between rounded-lg border bg-accent px-4 py-3 text-sm font-medium text-accent-foreground hover:border-primary/50">
                  <span>Booking <span className="font-mono">{call.appointments.booking_code}</span></span>
                  <ArrowRight className="size-4" />
                </Link>
              ) : null}
              <section>
                <h3 className="mb-2 text-sm font-semibold">Summary</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{call.summary || "No summary for this call."}</p>
              </section>
              {call.outcome !== "not_connected" ? <RecordingPlayer key={call.id} callId={call.id} /> : null}
              <section>
                <h3 className="mb-2 text-sm font-semibold">Transcript</h3>
                {call.transcript ? (
                  <div className="rounded-lg border bg-background p-4"><TranscriptView text={call.transcript} /></div>
                ) : (
                  <p className="text-sm text-muted-foreground">No transcript.</p>
                )}
              </section>
              {showRaw && call.raw ? (
                <details className="rounded-lg border bg-background">
                  <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium">Raw webhook data (admin)</summary>
                  <pre className="max-h-96 overflow-auto border-t p-4 text-xs leading-relaxed">{JSON.stringify(call.raw, null, 2)}</pre>
                </details>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
