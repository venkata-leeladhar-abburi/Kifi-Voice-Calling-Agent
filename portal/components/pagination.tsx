import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Previous / next links that keep the current filters. */
export function Pagination({
  page, pageSize, total, basePath, params,
}: { page: number; pageSize: number; total: number; basePath: string; params: Record<string, string> }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(params);
    if (p > 1) sp.set("page", String(p));
    else sp.delete("page");
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const btn = "inline-flex h-10 items-center gap-1 rounded-lg border bg-card px-3 text-sm font-medium outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40";
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
      <span className="tabular-nums">{first}–{last} of {total}</span>
      <div className="flex items-center gap-2">
        {page > 1 ? <Link href={href(page - 1)} className={btn}><ChevronLeft className="size-4" /> Previous</Link> : <span className={cn(btn, "pointer-events-none opacity-40")} aria-disabled><ChevronLeft className="size-4" /> Previous</span>}
        <span className="tabular-nums">Page {page} of {pages}</span>
        {page < pages ? <Link href={href(page + 1)} className={btn}>Next <ChevronRight className="size-4" /></Link> : <span className={cn(btn, "pointer-events-none opacity-40")} aria-disabled>Next <ChevronRight className="size-4" /></span>}
      </div>
    </nav>
  );
}
