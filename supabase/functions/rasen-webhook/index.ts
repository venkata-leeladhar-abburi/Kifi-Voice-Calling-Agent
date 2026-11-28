// Kifi Hospital — receives Rasen's call webhooks and stores them in call_logs, so the staff portal shows every call
// with its outcome, summary and transcript, linked to the booking it produced.
// URL: https://<project>.supabase.co/functions/v1/rasen-webhook
//
// Rasen events (docs.rasen.ai/reference/webhook-events). Subscribe the endpoint to all four:
//   call.completed  connected call ended            -> call row: direction, times, duration, status
//   call.failed     call never connected            -> call row with outcome "not_connected"
//   call.analyzed   transcript/summary/extraction   -> fills summary, transcript, outcome, booking link
//   tool.failed     a tool call failed during a call -> noted on the call row (raw.tool_failures) for debugging
// Events can arrive in any order and more than once, so every write MERGES into the row for that call and never
// blanks a field another event already filled. Rasen bodies never contain phone numbers or recording links;
// the caller's phone comes from the booking (via the "booking_code" extraction field) or a "caller_phone" field.
//
// Security: Standard Webhooks signature (see verifySignature). Until RASEN_WEBHOOK_SECRET (the whsec_... value shown
// once when the endpoint is created in Rasen) is set, signatures are not checked — fine for a demo, not for a hospital.
// Secrets: RASEN_WEBHOOK_SECRET, plus the automatic SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// Standard Webhooks (docs.rasen.ai/guides/webhooks):
//   headers webhook-id, webhook-timestamp, webhook-signature = "v1,<base64 HMAC-SHA256>" (two values during rotation)
//   signed content = "{webhook-id}.{webhook-timestamp}.{raw body}", key = base64-decoded part of the secret after "whsec_"
//   reject timestamps more than 5 minutes off.
async function verifySignature(req: Request, raw: string): Promise<boolean> {
  const secret = Deno.env.get("RASEN_WEBHOOK_SECRET");
  if (!secret) return true;
  const id = req.headers.get("webhook-id");
  const ts = req.headers.get("webhook-timestamp");
  const sigHeader = req.headers.get("webhook-signature");
  if (!id || !ts || !sigHeader) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;

  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${raw}`));
  const expected = btoa(String.fromCharCode(...new Uint8Array(sig)));

  return sigHeader.split(" ").some((part) => {
    const [version, value] = part.split(",");
    return version === "v1" && value !== undefined && timingSafeEqual(value, expected);
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type Json = Record<string, unknown>;
type RasenCall = {
  id: string;
  agent_id?: string;
  direction?: string;
  created_at?: string;
  ended_at?: string | null;
  end_reason?: string | null;
  dial_outcome?: string | null;
  state?: string;
  transfer_destination_label?: string | null;
  metadata?: Record<string, unknown> | null;
};
type Turn = { speaker?: string; text?: string };
type Field = { name: string; value: unknown; state?: string };

const ok = (body: Json = { ok: true }) =>
  new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });

// Outcomes the portal knows (portal/lib/calls.ts). Rasen's "no_action" option is shown as "info".
const OUTCOMES = new Set(["booked", "rescheduled", "cancelled", "info", "emergency", "transferred", "not_connected"]);

function normalizePhone(v: unknown): string | null {
  const d = String(v ?? "").replace(/\D/g, "");
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
  return /^[6-9]\d{9}$/.test(ten) ? `+91${ten}` : null;
}

/**
 * Bookings Asha made during this call, found without the transcript: appointments created by the voice agent
 * between the call's start and end (+1 min) that aren't linked to a call yet. Used when Rasen gives no extraction
 * (e.g. no transcript). Only trusted when they all belong to one phone number, so two callers at the same moment
 * are never mixed up. Marks them with the call id and returns the latest live one.
 */
async function linkBookingsMadeDuringCall(callId: string, call: RasenCall | null, phone: string | null) {
  if (!call?.created_at || !call?.ended_at) return null;
  const until = new Date(Date.parse(call.ended_at) + 60_000).toISOString();
  let q = supabase
    .from("appointments")
    .select("id, phone, status, rescheduled_from, created_at")
    .eq("source", "voice_agent")
    .is("rasen_call_id", null)
    .gte("created_at", call.created_at)
    .lte("created_at", until)
    .order("created_at");
  if (phone) q = q.eq("phone", phone);
  const { data } = await q;
  const found = (data ?? []) as { id: string; phone: string; status: string; rescheduled_from: string | null }[];
  if (!found.length || new Set(found.map((a) => a.phone)).size !== 1) return null;
  await supabase.from("appointments").update({ rasen_call_id: callId }).in("id", found.map((a) => a.id));
  const live = found.filter((a) => a.status !== "cancelled" && a.status !== "rescheduled");
  const main = live[live.length - 1] ?? found[found.length - 1];
  return { appointmentId: main.id, phone: main.phone, outcome: main.rescheduled_from ? "rescheduled" : "booked" };
}

function fieldValue(fields: Field[] | undefined, name: string): string | null {
  const f = fields?.find((x) => x.name === name);
  if (!f || f.value === null || f.value === undefined || f.state === "not_found") return null;
  const v = String(f.value).trim();
  return v === "" ? null : v;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const raw = await req.text();
  if (!(await verifySignature(req, raw))) return new Response("invalid signature", { status: 401 });

  let event: Json;
  try { event = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  const type = String(event.type ?? "");
  const data = (event.data ?? {}) as Json;

  if (type === "webhook.test") {
    console.log("rasen webhook test received", event.id);
    return ok({ ok: true, test: true });
  }
  if (!["call.completed", "call.failed", "call.analyzed", "tool.failed"].includes(type)) {
    return ok({ ok: true, ignored: type }); // Rasen adds event types over time: accept and ignore unknown ones
  }

  const call = (data.call ?? null) as RasenCall | null;
  const callId = call?.id ?? (data.call_id as string | undefined) ?? null;
  if (!callId) return ok({ ok: true, skipped: "no call id" });

  // What we already know about this call (events can come in any order, and more than once)
  const { data: existing } = await supabase
    .from("call_logs").select("id, raw, appointment_id, phone, outcome").eq("rasen_call_id", callId).maybeSingle();
  const prevRaw = (existing?.raw ?? {}) as Json;

  // Only set fields we actually have, so a later event never blanks an earlier one.
  const row: Json = { rasen_call_id: callId };
  const set = (k: string, v: unknown) => { if (v !== null && v !== undefined && v !== "") row[k] = v; };

  if (call) {
    set("direction", call.direction);
    if (!existing?.phone) set("phone", normalizePhone(call.metadata?.phone));
    set("started_at", call.created_at);
    set("ended_at", call.ended_at);
    if (call.created_at && call.ended_at) {
      set("duration_seconds", Math.max(0, Math.round((Date.parse(call.ended_at) - Date.parse(call.created_at)) / 1000)));
    }
  }

  let raw_: Json = { ...prevRaw };

  if (type === "call.completed") {
    set("status", call?.end_reason ? `completed (${call.end_reason})` : "completed");
    if (!existing?.outcome && call?.transfer_destination_label) set("outcome", "transferred");
    if (!existing?.appointment_id) {
      const linked = await linkBookingsMadeDuringCall(callId, call, (row.phone as string) ?? existing?.phone ?? null);
      if (linked) {
        set("appointment_id", linked.appointmentId);
        if (!existing?.phone) set("phone", linked.phone);
        if (!existing?.outcome) set("outcome", linked.outcome);
      }
    }
    raw_.completed = data;
  }

  if (type === "call.failed") {
    set("status", call?.dial_outcome ? `failed (${call.dial_outcome})` : "failed");
    set("outcome", "not_connected");
    raw_.failed = data;
  }

  if (type === "call.analyzed") {
    const transcript = data.transcript as { turns?: Turn[]; truncated?: boolean } | undefined;
    const summary = data.summary as { summary?: string } | undefined;
    const extraction = data.extraction as { fields?: Field[] } | undefined;
    const fields = extraction?.fields;

    set("summary", summary?.summary);
    if (transcript?.turns?.length) {
      set("transcript", transcript.turns.map((t) => `${t.speaker ?? "?"}: ${t.text ?? ""}`).join("\n"));
    }

    const outcomeRaw = fieldValue(fields, "outcome")?.toLowerCase().replace(/\s+/g, "_");
    const outcome = outcomeRaw === "no_action" ? "info" : outcomeRaw;

    // Link to the booking Asha made/changed on this call
    const code = fieldValue(fields, "booking_code")?.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const bookingCode = code ? (code.startsWith("KF") ? code : `KF${code}`) : null;
    if (bookingCode && /^KF\d{4,6}$/.test(bookingCode)) {
      const { data: appt } = await supabase
        .from("appointments").select("id, phone, rasen_call_id").eq("booking_code", bookingCode).maybeSingle();
      if (appt) {
        set("appointment_id", appt.id);
        if (!existing?.phone) set("phone", appt.phone);
        if (!appt.rasen_call_id) await supabase.from("appointments").update({ rasen_call_id: callId }).eq("id", appt.id);
      }
    }
    if (!row.phone && !existing?.phone) set("phone", normalizePhone(fieldValue(fields, "caller_phone")));

    // No booking code from extraction (e.g. Rasen made no transcript)? Find what Asha booked during the call.
    let linkedOutcome: string | null = null;
    if (!row.appointment_id && !existing?.appointment_id) {
      const linked = await linkBookingsMadeDuringCall(callId, call, (row.phone as string) ?? existing?.phone ?? null);
      if (linked) {
        set("appointment_id", linked.appointmentId);
        if (!row.phone && !existing?.phone) set("phone", linked.phone);
        linkedOutcome = linked.outcome;
      }
    }

    const hasBooking = Boolean(row.appointment_id || existing?.appointment_id);
    if (outcome && OUTCOMES.has(outcome)) set("outcome", outcome);
    else if (linkedOutcome) set("outcome", linkedOutcome);
    else if (!existing?.outcome && call?.transfer_destination_label) set("outcome", "transferred");
    else if (!existing?.outcome) set("outcome", hasBooking ? "booked" : "info");

    raw_.analyzed = {
      extraction: fields ?? null,
      recording_available: (data.recording as { available?: boolean } | undefined)?.available ?? null,
      transcript_truncated: transcript?.truncated ?? null,
      truncated: data.truncated ?? null,
    };
  }

  if (type === "tool.failed") {
    const run = (data.run ?? {}) as Json;
    const note = { tool: run.tool_name, state: run.state, reason: run.reason, error_class: run.error_class, http_status: run.http_status, latency_ms: run.latency_ms, at: run.ended_at };
    console.warn("rasen tool failed", callId, JSON.stringify(note));
    const prev = Array.isArray(prevRaw.tool_failures) ? prevRaw.tool_failures : [];
    raw_.tool_failures = [...prev, note].slice(-20);
  }

  raw_ = { ...raw_, agent_id: call?.agent_id ?? prevRaw.agent_id ?? null, last_event: type, last_event_at: event.created_at };
  row.raw = raw_;

  const { error } = await supabase.from("call_logs").upsert(row, { onConflict: "rasen_call_id" });
  if (error) {
    console.error("call_logs write failed", error);
    return new Response("db error", { status: 500 }); // Rasen retries
  }
  return ok();
});
