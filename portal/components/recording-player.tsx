"use client";

import { useState } from "react";
import { Download, Headphones, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

type State = { kind: "idle" } | { kind: "checking" } | { kind: "ready" } | { kind: "error"; message: string } | { kind: "unplayable" };

/**
 * Staff-only call recording. Nothing is fetched until someone clicks Play (saves Rasen requests and keeps
 * patient audio off the page until it's wanted). Streams through /api/recordings/<id>.
 */
export function RecordingPlayer({ callId }: { callId: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const src = `/api/recordings/${callId}`;

  async function load() {
    setState({ kind: "checking" });
    try {
      const res = await fetch(`${src}?probe=1`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      setState(res.ok && body.ok ? { kind: "ready" } : { kind: "error", message: body.message ?? "Couldn't load the recording." });
    } catch (e) {
      const timedOut = e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError");
      setState({ kind: "error", message: timedOut ? "The recording took too long to load. Try again." : "Couldn't reach the server. Check the connection and try again." });
    }
  }

  return (
    <section aria-label="Call recording" className="grid gap-2">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Headphones className="size-4 text-primary" /> Recording</h3>
      {state.kind === "idle" || state.kind === "checking" ? (
        <Button variant="outline" onClick={load} disabled={state.kind === "checking"} className="justify-self-start">
          {state.kind === "checking" ? <Loader2 className="animate-spin" /> : <Play />} Play recording
        </Button>
      ) : state.kind === "ready" ? (
        <>
          <audio controls autoPlay preload="auto" src={src} className="w-full" onError={() => setState({ kind: "unplayable" })}>
            <a href={`${src}?download=1`}>Download the recording</a>
          </audio>
          <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Stereo: caller on the left, Asha on the right.</span>
            <a href={`${src}?download=1`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <Download className="size-3.5" /> Download
            </a>
          </p>
        </>
      ) : state.kind === "unplayable" ? (
        <p className="text-sm text-muted-foreground">
          This browser can&apos;t play the recording format (OGG). Use Chrome, Edge or Firefox, or{" "}
          <a href={`${src}?download=1`} className="font-medium text-primary hover:underline">download it</a>.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <Button variant="ghost" size="sm" onClick={load}>Try again</Button>
        </div>
      )}
    </section>
  );
}
