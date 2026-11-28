import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleAlert, Clock, History, Info, MapPin, PhoneCall, Sparkles, UserRound } from "lucide-react";
import { AppointmentActions } from "@/components/appointment-actions";
import { CopyButton } from "@/components/copy-button";
import { NotesEditor } from "@/components/notes-editor";
import { RecordingPlayer } from "@/components/recording-player";
import { SourceBadge, StatusBadge, ReminderBadge } from "@/components/status-badge";
import { TranscriptView } from "@/components/transcript-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  APPOINTMENT_COLUMNS, GENDER_LABEL, RELATION_LABEL, STATUS_LABEL, actorLabel, type Appointment, type Status,
} from "@/lib/appointments";
import { formatPhone, telHref } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { formatClock, formatStampIST } from "@/lib/time";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return { title: "Appointment" };
  const supabase = await createClient();
  const { data } = await supabase.from("appointments").select("booking_code").eq("id", id).maybeSingle();
  return { title: data?.booking_code ?? "Appointment" };
}

type Event = { id: number; from_status: Status | null; to_status: Status | null; actor: string | null; created_at: string };
type Call = {
  id: string; started_at: string | null; duration_seconds: number | null; outcome: string | null; summary: string | null;
  transcript: string | null; recording_url: string | null; direction: string | null;
};

export default async function AppointmentPage({ params }: Params) {
  await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase.from("v_appointments").select(APPOINTMENT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const a = data as unknown as Appointment;

  const callCols = "id, started_at, duration_seconds, outcome, summary, transcript, recording_url, direction";
  const [events, dept, settings, callByAppt, callByRasen, previous, next] = await Promise.all([
    supabase.from("appointment_events").select("id, from_status, to_status, actor, created_at").eq("appointment_id", id).order("created_at"),
    supabase.from("departments").select("location").eq("code", a.department_code).maybeSingle(),
    supabase.from("hospital_settings").select("registration_fee, booking_window_days, grace_minutes").eq("id", 1).maybeSingle(),
    supabase.from("call_logs").select(callCols).eq("appointment_id", id).order("started_at", { ascending: false }).limit(1).maybeSingle(),
    a.rasen_call_id
      ? supabase.from("call_logs").select(callCols).eq("rasen_call_id", a.rasen_call_id).maybeSingle()
      : Promise.resolve({ data: null }),
    a.rescheduled_from
      ? supabase.from("v_appointments").select("id, booking_code, date_label, time_label").eq("id", a.rescheduled_from).maybeSingle()
      : Promise.resolve({ data: null }),
    a.status === "rescheduled"
      ? supabase.from("v_appointments").select("id, booking_code, date_label, time_label").eq("rescheduled_from", id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const call = (callByAppt.data ?? callByRasen.data) as Call | null;
  const regFee = a.visit_type === "new" ? (settings.data?.registration_fee ?? 0) : 0;
  const [h, m] = a.start_time.split(":").map(Number);
  const arriveBy = formatClock(`${Math.floor((h * 60 + m - 15) / 60)}:${(h * 60 + m - 15) % 60}`);
  const timeline = (events.data ?? []) as Event[];
  const prev = previous.data as { id: string; booking_code: string; date_label: string; time_label: string } | null;
  const nxt = next.data as { id: string; booking_code: string; date_label: string; time_label: string } | null;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Today
      </Link>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-3xl font-semibold tracking-tight tabular-nums">{a.booking_code}</h1>
            <CopyButton value={a.booking_code} label="Copy booking code" />
            <StatusBadge status={a.status} />
            <SourceBadge source={a.source} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {a.patient_name} with {a.doctor_name} · {a.date_label}, {a.time_label} · booked {formatStampIST(a.created_at)}
          </p>
        </div>
        <AppointmentActions appt={a} bookingWindowDays={settings.data?.booking_window_days ?? 14} variant="detail" />
      </div>

      {/* Rescheduled / cancelled banners */}
      {nxt ? (
        <Banner tone="slate">
          Moved to <LinkTo id={nxt.id} code={nxt.booking_code} /> on {nxt.date_label}, {nxt.time_label}. This booking is no longer active.
        </Banner>
      ) : null}
      {prev ? (
        <Banner tone="slate">
          Rescheduled from <LinkTo id={prev.id} code={prev.booking_code} /> ({prev.date_label}, {prev.time_label}).
        </Banner>
      ) : null}
      {a.status === "cancelled" ? (
        <Banner tone="red">
          Cancelled{a.cancelled_at ? ` on ${formatStampIST(a.cancelled_at)}` : ""}{a.cancel_reason ? `: ${a.cancel_reason}` : "."}
        </Banner>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="size-4 text-primary" /> Appointment</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Field label="Doctor" value={a.doctor_name} />
                <Field label="Department" value={a.department_name} />
                <Field label="Date" value={a.date_label} />
                <Field label="Time" value={<>{a.time_label} <span className="text-muted-foreground">· arrive by {arriveBy}</span></>} />
                <Field label="Where" value={<span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{[dept.data?.location, a.room ? `Room ${a.room}` : null].filter(Boolean).join(", ") || "—"}</span>} />
                <Field
                  label="Pay at counter"
                  value={<>Rs {a.consultation_fee + regFee}{regFee ? <span className="text-muted-foreground"> ({a.consultation_fee} consultation + {regFee} registration)</span> : null}</>}
                />
                {a.arrived_at ? <Field label="Arrived at" value={formatStampIST(a.arrived_at)} /> : null}
                {a.status === "booked" || a.status === "confirmed" ? <Field label="Reminder" value={<ReminderBadge status={a.reminder_status} className="text-sm" />} /> : null}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><UserRound className="size-4 text-primary" /> Patient</CardTitle>
              <Link href={`/patients/${a.patient_id}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                Patient history <ArrowRight className="size-4" />
              </Link>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Field label="Name" value={a.patient_name} />
                <Field label="Age · Gender" value={[a.patient_age != null ? `${a.patient_age} years` : null, a.patient_gender ? GENDER_LABEL[a.patient_gender] : null].filter(Boolean).join(" · ") || "—"} />
                <Field label="Phone" value={<a href={telHref(a.phone)} className="tabular-nums hover:text-primary hover:underline">{formatPhone(a.phone)}</a>} />
                <Field label="Relation to caller" value={RELATION_LABEL[a.relation] ?? a.relation} />
                <Field label="Visit type" value={a.visit_type === "new" ? "New visit" : "Follow-up"} />
                <Field label="Email" value={a.email || "—"} />
                <div className="sm:col-span-2"><Field label="Reason (caller's words)" value={a.reason || "—"} /></div>
              </dl>
            </CardContent>
          </Card>

          {call ? (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2"><PhoneCall className="size-4 text-primary" /> Call with Asha</CardTitle>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {call.started_at ? formatStampIST(call.started_at) : ""}
                  {call.duration_seconds ? ` · ${Math.floor(call.duration_seconds / 60)}:${String(call.duration_seconds % 60).padStart(2, "0")}` : ""}
                  {call.outcome ? ` · ${call.outcome.replace("_", " ")}` : ""}
                </span>
              </CardHeader>
              <CardContent className="grid gap-5">
                {call.summary ? <p className="text-sm leading-relaxed">{call.summary}</p> : null}
                {call.outcome !== "not_connected" ? <RecordingPlayer callId={call.id} /> : null}
                {call.transcript ? (
                  <div className="max-h-[28rem] overflow-y-auto rounded-lg border bg-background p-4">
                    <TranscriptView text={call.transcript} />
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : a.source === "voice_agent" ? (
            <Card className="border-dashed bg-transparent shadow-none">
              <CardContent className="flex items-start gap-3 text-sm text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" />
                <p>The call&apos;s summary, transcript and recording will show here once Rasen&apos;s webhook is connected to Supabase.</p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Staff notes</CardTitle></CardHeader>
            <CardContent><NotesEditor id={a.id} initial={a.notes ?? ""} /></CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="size-4 text-primary" /> History</CardTitle></CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="text-sm text-muted-foreground">No changes recorded.</p>
              ) : (
                <ol className="relative grid gap-5 border-l pl-5">
                  {timeline.map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary ring-1 ring-primary/30" aria-hidden />
                      <p className="text-sm font-medium">
                        {e.from_status ? (
                          <>{STATUS_LABEL[e.from_status] ?? e.from_status} → {STATUS_LABEL[e.to_status as Status] ?? e.to_status}</>
                        ) : (
                          <>Created as {STATUS_LABEL[e.to_status as Status] ?? e.to_status}</>
                        )}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        {e.actor === "voice_agent" ? <Sparkles className="size-3 text-primary" /> : null}
                        {actorLabel(e.actor)} · {formatStampIST(e.created_at)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm break-words">{value}</dd>
    </div>
  );
}

function Banner({ tone, children }: { tone: "slate" | "red"; children: React.ReactNode }) {
  return (
    <div
      className={
        tone === "red"
          ? "mb-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          : "mb-6 flex items-start gap-2 rounded-lg border bg-secondary px-4 py-3 text-sm text-foreground"
      }
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

function LinkTo({ id, code }: { id: string; code: string }) {
  return (
    <Link href={`/appointments/${id}`} className="font-mono font-semibold text-primary hover:underline">
      {code}
    </Link>
  );
}
