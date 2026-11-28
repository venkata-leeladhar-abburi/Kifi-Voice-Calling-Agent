"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { formatPhone, maskPhone, telHref } from "@/lib/phone";

/** Masked phone; click to show the full number (then it becomes a tap-to-call link). */
export function PhoneReveal({ phone }: { phone: string }) {
  const [shown, setShown] = useState(false);
  if (shown) {
    return (
      <a href={telHref(phone)} className="font-medium tabular-nums text-foreground hover:text-primary hover:underline">
        {formatPhone(phone)}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      className="group inline-flex items-center gap-1.5 rounded tabular-nums text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
      aria-label="Show full phone number"
    >
      {maskPhone(phone)}
      <Eye className="size-3.5 opacity-60 group-hover:opacity-100" aria-hidden />
    </button>
  );
}
