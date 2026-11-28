"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useUrlParams } from "@/components/use-url-params";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Search input that writes ?q= on Enter. */
export function SearchBox({ placeholder, label = "Search" }: { placeholder: string; label?: string }) {
  const { params, set } = useUrlParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  return (
    <form role="search" className="relative w-full max-w-md" onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() || null }); }}>
      <Label htmlFor="page-q" className="sr-only">{label}</Label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input id="page-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="pl-9" />
    </form>
  );
}
