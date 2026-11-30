import Link from "next/link";
import { formatInTimeZone } from "date-fns-tz";
import { TZ, dateAtNoonIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export type WeekRow = { id: string; name: string; room: string | null; days: { date: string; booked: number; open: number; blocked: number }[] };

export function ScheduleWeek({ rows, days, today, dept }: { rows: WeekRow[]; days: string[]; today: string; dept: string }) {
  if (rows.length === 0) {
    return <div className="rounded-[20px] bg-card px-6 py-16 text-center text-sm text-muted-foreground">No active doctors in this department.</div>;
  }
  return (
    <div className="overflow-x-auto rounded-[20px] bg-card">
      <table className="w-full min-w-[720px] text-sm">
        <caption className="sr-only">Booked and total slots per doctor per day</caption>
        <thead>
          <tr className="border-b">
            <th scope="col" className="sticky left-0 z-10 w-36 bg-card px-4 py-3 text-left text-xs font-medium text-muted-foreground sm:w-56">Doctor</th>
            {days.map((d) => (
              <th key={d} scope="col" className={cn("px-2 py-3 text-center text-xs font-medium", d === today ? "text-primary" : "text-muted-foreground")}>
                <span className="block">{formatInTimeZone(dateAtNoonIST(d), TZ, "EEE")}</span>
                <span className="block text-sm text-foreground tabular-nums">{formatInTimeZone(dateAtNoonIST(d), TZ, "d MMM")}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 text-left shadow-[1px_0_0_var(--border)] sm:shadow-none">
                <span className="block font-medium">{r.name}</span>
                {r.room ? <span className="block text-xs font-normal text-muted-foreground">Room {r.room}</span> : null}
              </th>
              {r.days.map((d) => {
                const total = d.booked + d.open;
                const pct = total ? Math.round((d.booked / total) * 100) : 0;
                return (
                  <td key={d.date} className="p-1.5">
                    {total === 0 && d.blocked === 0 ? (
                      <span className="flex h-14 items-center justify-center text-muted-foreground/50">—</span>
                    ) : (
                      <Link
                        href={`/schedule?view=day&dept=${dept}&date=${d.date}`}
                        className="flex h-14 flex-col justify-center gap-1.5 rounded-lg border px-2.5 outline-none hover:border-primary/50 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40"
                        aria-label={`${r.name}, ${d.date}: ${d.booked} of ${total} booked${d.blocked ? `, ${d.blocked} blocked` : ""}`}
                      >
                        <span className="flex items-baseline justify-between text-xs tabular-nums">
                          <span><span className="text-sm font-semibold">{d.booked}</span>/{total}</span>
                          {d.blocked ? <span className="text-muted-foreground">{d.blocked} blk</span> : null}
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-secondary">
                          <span className={cn("block h-full rounded-full", pct >= 90 ? "bg-red-500" : pct >= 60 ? "bg-amber-500" : "bg-primary")} style={{ width: `${pct}%` }} />
                        </span>
                      </Link>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
