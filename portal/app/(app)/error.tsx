"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

// Shown if a page fails to load (e.g. the internet drops). The sidebar stays usable.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-20 text-center" role="alert">
      <span className="flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-700"><TriangleAlert className="size-6" /></span>
      <h1 className="text-xl font-semibold">{offline ? "You're offline" : "This page didn't load"}</h1>
      <p className="text-sm text-muted-foreground">
        {offline ? "Check the internet connection, then try again." : "Something went wrong while loading. Trying again usually fixes it."}
        {error.digest ? <span className="mt-1 block font-mono text-xs">Ref: {error.digest}</span> : null}
      </p>
      <div className="flex gap-2">
        <Button onClick={reset}><RotateCcw /> Try again</Button>
        <Button variant="outline" asChild><Link href="/">Go to Today</Link></Button>
      </div>
    </div>
  );
}
