// The Today dashboard cards (sage design). Presentational only: the page loads the numbers.
import Link from "next/link";
import {
  Building2, CalendarClock, ChevronRight, HeartPulse, Mic, PhoneCall, Plus, Search, SendHorizontal,
  TrendingUp, UserCheck, UserRoundCheck, UserRoundX, Users,
} from "lucide-react";
import type { DashboardData, DoctorState } from "@/lib/dashboard";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const card = "rounded-[20px] bg-card";
const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/40";

export function TodayDashboard({ data }: { data: DashboardData }) {
  return (
    <div className="grid grid-cols-1 gap-5">
      {/* Heading row */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-5 pb-5">
        <div className="min-w-0">
          <h1 className="text-[40px] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-[56px]">Today&apos;s Front Desk</h1>
          <p className="mt-3 text-base text-muted-foreground">
            Track appointments, doctor availability and calls Asha has answered, all from one place.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="flex items-center gap-2 text-base font-semibold sm:justify-end">
            <Building2 className="size-4 text-muted-foreground" aria-hidden /> {data.hospitalName}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">{data.dateLabel}</p>
        </div>
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:h-[408px] xl:grid-cols-[minmax(0,2.25fr)_minmax(0,1fr)_minmax(0,1.03fr)]">
        <Overview data={data} />
        <Doctors doctors={data.doctors} />
        <Upcoming data={data} />
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:h-[408px] xl:grid-cols-[minmax(0,0.93fr)_minmax(0,2.25fr)_minmax(0,1.1fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-rows-[190px_minmax(0,1fr)]">
          <AshaShare asha={data.asha} />
          <OpdHours opd={data.opd} />
        </div>
        <Activity data={data} />
        <Assistant data={data} />
      </div>
    </div>
  );
}

/* ───────────────────────── Appointment overview ───────────────────────── */

function Overview({ data }: { data: DashboardData }) {
  const o = data.overview;
  const pct = (n: number) => (o.total === 0 ? 0 : Math.round((n / o.total) * 100));
  const done = pct(o.completed);
  const seen = Math.max(done, pct(o.seen));
  const tiles = [
    { label: "Total\nappointments", value: o.total, of: null, icon: Users, ratio: 1 },
    { label: "Checked\nin", value: o.seen, of: o.total, icon: UserRoundCheck, ratio: o.total ? o.seen / o.total : 0 },
    { label: "Consultations\ndone", value: o.completed, of: o.total, icon: HeartPulse, ratio: o.total ? o.completed / o.total : 0 },
    { label: "No-show\npatients", value: o.missed, of: o.total, icon: UserRoundX, ratio: o.total ? o.missed / o.total : 0 },
  ];

  return (
    <section className={cn(card, "flex flex-col p-5 lg:col-span-2 xl:col-span-1")} aria-labelledby="ov-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ov-title" className="text-2xl font-semibold tracking-[-0.02em]">Appointment Overview</h2>
        <span className="inline-flex h-9 items-center rounded-full border bg-white px-4 text-sm font-medium text-foreground/80">Today</span>
      </div>

      <div className="mt-6">
        <div className="relative">
          <p className="text-base font-medium">Total progress</p>
          <Marker at={done} icon={UserCheck} label={`${done}% done`} />
          <Marker at={seen} icon={HeartPulse} label={`${seen}% checked in`} />
        </div>
        <div
          className="relative mt-3 flex h-2 overflow-hidden rounded-full track-hatch"
          role="img"
          aria-label={`${done}% of today's appointments done, ${seen}% checked in`}
        >
          <span className="h-full bg-[#8aa96e]" style={{ width: `${done}%` }} />
          <span className="h-full bg-[var(--sage-deep)]" style={{ width: `${seen - done}%` }} />
        </div>
        <div className="relative mt-2 h-4 text-xs text-muted-foreground tabular">
          <span className="absolute left-0">0%</span>
          {done > 6 && done < 92 ? <span className="absolute -translate-x-1/2" style={{ left: `${done}%` }}>{done}%</span> : null}
          {seen - done > 6 && seen < 92 ? <span className="absolute -translate-x-1/2" style={{ left: `${seen}%` }}>{seen}%</span> : null}
          <span className="absolute right-0">100%</span>
        </div>
      </div>

      <div className="mt-4 grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col items-center justify-center rounded-2xl bg-[var(--tile)] px-2 py-5 text-center">
            <Ring ratio={t.ratio} icon={t.icon} />
            <p className="mt-3 text-base leading-[1.2] font-semibold whitespace-pre-line">{t.label}</p>
            <p className="mt-3 text-base font-medium tabular">
              {t.value}
              {t.of !== null ? <span className="text-muted-foreground"> / {t.of}</span> : null}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Marker({ at, icon: Icon, label }: { at: number; icon: React.ElementType; label: string }) {
  if (at <= 0 || at >= 100) return null;
  return (
    <span className="absolute -bottom-[17px] flex -translate-x-1/2 flex-col items-center" style={{ left: `${at}%` }} title={label}>
      <Icon className="size-3.5 text-foreground/80" strokeWidth={1.75} aria-hidden />
      <span className="mt-0.5 h-[14px] w-px bg-foreground" />
      <span className="-mt-px size-[5px] rounded-full bg-foreground" />
    </span>
  );
}

function Ring({ ratio, icon: Icon }: { ratio: number; icon: React.ElementType }) {
  const r = 21;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex size-14 items-center justify-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="#ffffff" stroke="#e2e3df" strokeWidth="2" />
        {ratio > 0 ? (
          <circle
            cx="24" cy="24" r={r} fill="none" stroke="var(--sage-deep)" strokeWidth="2" strokeLinecap="round"
            strokeDasharray={`${Math.max(0.02, Math.min(1, ratio)) * c} ${c}`}
          />
        ) : null}
      </svg>
      <Icon className="relative size-5 text-foreground/85" strokeWidth={1.75} aria-hidden />
    </span>
  );
}

/* ───────────────────────── Doctors ───────────────────────── */

const STATE: Record<DoctorState, { label: string; chip: string; dot: string }> = {
  on_duty: { label: "On duty", chip: "bg-[#e3eeee] text-[#2f5d5b]", dot: "bg-[#3b8f8a]" },
  available: { label: "Available", chip: "bg-[#e9f1df] text-[#3f5f2a]", dot: "bg-[#6b9a46]" },
  off_duty: { label: "Off duty", chip: "bg-[#eeeeec] text-[#5d5f5a]", dot: "bg-[#9a9c97]" },
  on_leave: { label: "On leave", chip: "bg-[#efefed] text-[#5d5f5a]", dot: "bg-[#e5484d]" },
};

function Doctors({ doctors }: { doctors: DashboardData["doctors"] }) {
  return (
    <section className={cn(card, "flex min-h-0 flex-col p-4")} aria-labelledby="doc-title">
      <div className="flex items-center justify-between px-1">
        <h2 id="doc-title" className="text-lg font-semibold">Doctors</h2>
        <Link
          href="/schedule"
          className={cn("inline-flex size-9 items-center justify-center rounded-full bg-[var(--tile)] text-foreground/70 transition-colors hover:bg-[#e6e6e3] hover:text-foreground", focus)}
          aria-label="Find a doctor's schedule"
        >
          <Search className="size-4" />
        </Link>
      </div>
      {doctors.length === 0 ? (
        <p className="m-auto px-4 text-center text-sm text-muted-foreground">No doctors are scheduled today.</p>
      ) : (
        <ul className="scroll-quiet mt-3 -mr-1 flex min-h-0 flex-1 flex-col gap-1.5 overflow-x-hidden overflow-y-auto pr-1">
          {doctors.map((d) => {
            const s = STATE[d.state];
            return (
              <li key={d.id} className="flex min-w-0 shrink-0 items-center gap-3 rounded-xl bg-white px-2.5 py-2.5">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e9ece4] text-[13px] font-semibold text-[#4b5d3d]" aria-hidden>
                  {initials(d.name.replace(/^Dr\.?\s+/i, ""))}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[15px] font-semibold">{d.name}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{d.specialty}</span>
                </span>
                <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium", s.chip)}>
                  <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />
                  {s.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ───────────────────────── Upcoming appointments ───────────────────────── */

const AVATAR_TONES = ["bg-[#dfe8d2] text-[#3f5530]", "bg-[#f3e6b8] text-[#6b5313]", "bg-[#ecdcee] text-[#6a3f70]", "bg-[#d9ebe8] text-[#2f5d5b]"];
const toneOf = (name: string) => AVATAR_TONES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_TONES.length];

function Upcoming({ data }: { data: DashboardData }) {
  return (
    <section className={cn(card, "flex min-h-0 flex-col p-4")} aria-labelledby="up-title">
      <div className="flex items-center gap-2 px-1">
        <h2 id="up-title" className="text-lg font-semibold">Appointments</h2>
        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--tile)] px-2 text-[13px] font-semibold tabular" aria-label={`${data.upcomingCount} still to come`}>
          {data.upcomingCount}
        </span>
        <Link href="/book" className={cn("ml-auto inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-[var(--tile)]", focus)}>
          <Plus className="size-3.5" /> Add new
        </Link>
      </div>
      {data.upcoming.length === 0 ? (
        <p className="m-auto px-4 text-center text-sm text-muted-foreground">No more appointments to come today.</p>
      ) : (
        <ul className="mt-2 grid min-h-0 flex-1 content-start divide-y divide-[#ececea] overflow-hidden">
          {data.upcoming.map((v) => (
            <li key={v.id}>
              <Link href={`/appointments/${v.id}`} className={cn("group flex items-center gap-3 rounded-lg px-1 py-[11px] transition-colors hover:bg-[var(--tile)]", focus)}>
                <span className="w-[66px] shrink-0 text-[24px] leading-none tracking-[-0.02em] tabular">{v.time}</span>
                <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold", toneOf(v.patient))} aria-hidden>
                  {initials(v.patient)}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[15px] font-semibold">{v.patient}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{v.detail}</span>
                </span>
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--tile)] text-muted-foreground transition-colors group-hover:bg-white group-hover:text-foreground" aria-hidden>
                  <ChevronRight className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────────────────────── Asha booking share ───────────────────────── */

function AshaShare({ asha }: { asha: DashboardData["asha"] }) {
  return (
    <section className={cn(card, "relative flex min-h-[190px] flex-col justify-between overflow-hidden p-4")} aria-labelledby="share-title">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[52px] leading-none font-normal tracking-[-0.03em] tabular">{asha.share === null ? "–" : `${asha.share}%`}</p>
        <p className="flex shrink-0 items-center gap-2.5 pt-1 text-xs text-foreground/75">
          <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--sage)]" aria-hidden /> Asha</span>
          <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[#d9b3dc]" aria-hidden /> Staff</span>
        </p>
      </div>
      <h2 id="share-title" className="relative z-10 max-w-[13ch] text-lg leading-[1.2] font-semibold" title="Share of bookings Asha made in the last 14 days">
        Asha booking share
      </h2>
      <MirrorChart days={asha.days} />
    </section>
  );
}

function smooth(points: [number, number][]) {
  if (points.length < 2) return "";
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[Math.max(0, i - 1)];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const [x3, y3] = points[Math.min(points.length - 1, i + 2)];
    d += ` C${x1 + (x2 - x0) / 6},${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6},${y2 - (y3 - y1) / 6} ${x2},${y2}`;
  }
  return d;
}

function MirrorChart({ days }: { days: { asha: number; staff: number }[] }) {
  const W = 150, H = 96, mid = 58, amp = 30;
  const max = Math.max(1, ...days.map((d) => Math.max(d.asha, d.staff)));
  const step = W / Math.max(1, days.length - 1);
  const top = days.map((d, i) => [i * step, mid - (d.asha / max) * amp] as [number, number]);
  const bottom = days.map((d, i) => [i * step, mid + (d.staff / max) * amp * 0.7] as [number, number]);
  const markX = W * 0.36;
  const total = days.reduce((n, d) => n + d.asha, 0);
  return (
    <div className="pointer-events-none absolute right-3 bottom-3 w-[55%] max-w-[180px]" aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id="dash-fade" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id="dash-fade-mask"><rect width={W} height={H} fill="url(#dash-fade)" /></mask>
        </defs>
        <g mask="url(#dash-fade-mask)">
          <path d={`${smooth(top)} L${W},${mid} L0,${mid} Z`} fill="#cfdcc0" />
          <path d={`${smooth(bottom)} L${W},${mid} L0,${mid} Z`} fill="#ecd6ee" />
        </g>
        <line x1={markX} x2={markX} y1={14} y2={H - 6} stroke="#141513" strokeWidth="1.2" />
        <circle cx={markX} cy={H - 6} r="2.4" fill="#141513" />
        <circle cx={markX} cy={mid - 18} r="2.4" fill="#141513" />
      </svg>
      <span
        className="absolute top-0 flex h-6 -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--forest)] px-2.5 text-xs font-medium text-white tabular"
        style={{ left: `${(markX / W) * 100}%` }}
      >
        <TrendingUp className="size-3" /> {total}
      </span>
    </div>
  );
}

/* ───────────────────────── OPD hours ───────────────────────── */

function OpdHours({ opd }: { opd: DashboardData["opd"] }) {
  return (
    <section className={cn(card, "flex flex-col justify-between gap-6 p-4")} aria-labelledby="opd-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="opd-title" className="text-lg font-semibold">OPD Hours</h2>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-white px-3 text-[13px] text-foreground/75">
          <CalendarClock className="size-3" aria-hidden /> Today
        </span>
      </div>
      {opd ? (
        <div>
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Day OPD</span>
            <span className="tabular">{opd.percent}%</span>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#efefed]" role="progressbar" aria-valuenow={opd.percent} aria-valuemin={0} aria-valuemax={100} aria-label="OPD day passed">
            <div className="h-full rounded-full bg-[#9ab382]" style={{ width: `${opd.percent}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[13px] text-muted-foreground tabular">
            <span>{opd.start} – {opd.end}</span>
            <span>{opd.note}</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No OPD today.</p>
      )}
    </section>
  );
}

/* ───────────────────────── Front desk activity + flow ───────────────────────── */

function Activity({ data }: { data: DashboardData }) {
  const a = data.activity;
  return (
    <section className={cn(card, "grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.88fr)] lg:col-span-2 xl:col-span-1")} aria-labelledby="act-title">
      <div className="flex min-h-0 flex-col justify-between gap-6 p-1">
        <h2 id="act-title" className="text-2xl font-semibold tracking-[-0.02em]">Front Desk Activity</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat icon={PhoneCall} label="Calls to Asha" value={a.calls} note={`${a.callsBooked} booked a visit`} href="/calls" />
          <Stat icon={Users} label="Walk-ins" value={a.walkIns} note={`+${a.newPatients} new patients today`} href="/walk-in" />
        </div>
      </div>
      <Flow flow={data.flow} />
    </section>
  );
}

function Stat({ icon: Icon, label, value, note, href }: { icon: React.ElementType; label: string; value: number; note: string; href: string }) {
  return (
    <Link href={href} className={cn("rounded-2xl bg-white p-4 transition-colors hover:bg-[#f6f7f3]", focus)}>
      <Icon className="size-[18px] text-foreground/80" strokeWidth={1.75} aria-hidden />
      <p className="mt-3 text-sm font-semibold">{label}</p>
      <p className="mt-4 text-[36px] leading-none tracking-[-0.02em] tabular">{value}</p>
      <p className="mt-2 text-sm text-muted-foreground">{note}</p>
    </Link>
  );
}

// Patient flow: one ring split into seen / to come / missed (the same validated colours as Reports), with the counts
// written out underneath so nothing depends on reading the ring alone.
const FLOW = [
  { key: "seen", label: "Seen", color: "#3f7a2a" },
  { key: "upcoming", label: "To come", color: "#c8901a" },
  { key: "missed", label: "Missed", color: "#a05ca8" },
] as const;

function Flow({ flow }: { flow: DashboardData["flow"] }) {
  const total = flow.seen + flow.upcoming + flow.missed;
  const r = 62, C = 2 * Math.PI * r, GAP = total > 0 && [flow.seen, flow.upcoming, flow.missed].filter(Boolean).length > 1 ? 6 : 0;
  let offset = 0;
  const segs = FLOW.map((f) => {
    const value = flow[f.key];
    const len = total === 0 ? 0 : (value / total) * C;
    const seg = { ...f, value, dash: Math.max(0, len - GAP), offset };
    offset += len;
    return seg;
  });

  return (
    <div className="flex min-h-[340px] flex-col rounded-[18px] bg-[var(--sage-soft)] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">Patient Flow</h3>
        <Link href="/reports" className={cn("inline-flex h-8 items-center gap-1 rounded-full bg-white/50 px-3 text-xs font-medium text-foreground/80 hover:bg-white/80 hover:text-foreground", focus)}>
          Reports <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="relative mx-auto my-2 aspect-square w-full max-w-[176px] flex-1">
        <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label={`${flow.seen} seen, ${flow.upcoming} to come, ${flow.missed} missed`}>
          <circle cx="80" cy="80" r={r} fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="16" />
          {segs.filter((sg) => sg.dash > 0).map((sg) => (
            <circle
              key={sg.key}
              cx="80" cy="80" r={r} fill="none" stroke={sg.color} strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${sg.dash} ${C}`}
              strokeDashoffset={-(sg.offset + GAP / 2)}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-[34px] leading-none font-semibold tracking-[-0.02em] tabular">{total}</p>
          <p className="mt-1 text-xs text-foreground/70">{total === 1 ? "patient today" : "patients today"}</p>
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-1.5">
        {segs.map((sg) => (
          <li key={sg.key} className="rounded-xl bg-white/60 px-2.5 py-2">
            <span className="flex items-center gap-1.5 text-xs text-foreground/75">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: sg.color }} aria-hidden />
              {sg.label}
            </span>
            <span className="mt-1 block text-lg leading-none font-semibold tabular">{sg.value}</span>
          </li>
        ))}
      </ul>

      {flow.slotsBooked !== null ? (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-medium text-foreground/80">
            <span>Slots booked today</span>
            <span className="tabular">{flow.slotsBooked}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/60" role="progressbar" aria-valuenow={flow.slotsBooked} aria-valuemin={0} aria-valuemax={100} aria-label="Slots booked today">
            <div className="h-full rounded-full bg-[var(--forest)]" style={{ width: `${flow.slotsBooked}%` }} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────────────────── Asha assistant ───────────────────────── */

const OUTCOME: Record<string, string> = {
  booked: "Booked", rescheduled: "Rescheduled", cancelled: "Cancelled", info: "Information", emergency: "Emergency",
  transferred: "Transferred", dropped: "Dropped",
};

function Assistant({ data }: { data: DashboardData }) {
  const a = data.assistant;
  return (
    <section className="asha-surface relative flex min-h-[340px] flex-col overflow-hidden rounded-[20px] p-4 text-white lg:col-span-2 xl:col-span-1" aria-labelledby="asha-title">
      <div className="flex items-center justify-between">
        <h2 id="asha-title" className="text-lg font-semibold">Asha Assistant</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-xs backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-[#c8f0a8]" aria-hidden /> Answering calls
        </span>
      </div>

      <div className="mt-auto">
        <div className="flex flex-wrap gap-1.5">
          <Chip href="/calls">Today&apos;s calls</Chip>
          <Chip href="/reminders">Reminders due</Chip>
        </div>
        <div className="mt-2.5 rounded-2xl bg-white/14 p-1.5 ring-1 ring-white/20 backdrop-blur-[2px]">
          <div className="flex items-center justify-between px-2 pt-1 pb-2 text-xs text-white/85">
            <span className="tabular">{a.callsToday} {a.callsToday === 1 ? "call" : "calls"} handled today</span>
            <Link href="/calls" className={cn("rounded-full bg-white/20 px-2 py-0.5 text-xs text-white hover:bg-white/30", focus)}>View all</Link>
          </div>
          <div className="rounded-xl bg-white p-3 text-foreground">
            <p className="line-clamp-3 min-h-[44px] text-sm leading-snug text-muted-foreground">
              {a.lastCall ? a.lastCall.summary : "No calls yet today. New calls appear here."}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <PhoneCall className="size-3.5" aria-hidden />
                <Mic className="size-3.5" aria-hidden />
                {a.lastCall ? <span className="tabular">{[OUTCOME[a.lastCall.outcome ?? ""] ?? null, a.lastCall.at].filter(Boolean).join(" · ")}</span> : null}
              </span>
              <Link
                href={a.lastCall ? `/calls?call=${a.lastCall.id}` : "/calls"}
                className={cn("inline-flex size-10 items-center justify-center rounded-full bg-[var(--forest)] text-white transition-transform hover:scale-105 active:scale-95 motion-reduce:transform-none", focus)}
                aria-label={a.lastCall ? "Open the last call" : "Open calls"}
              >
                <SendHorizontal className="size-4 -rotate-45" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("rounded-full bg-white/15 px-2.5 py-1 text-xs text-white ring-1 ring-white/20 hover:bg-white/25", focus)}>
      {children}
    </Link>
  );
}
