// Kifi Hospital — tools for the Rasen voice agent.
// One Edge Function, one URL per tool:  https://<project>.supabase.co/functions/v1/agent-tools/<tool_name>
// Rasen sends the tool arguments as JSON (POST). We call the matching database function and return its JSON.
// Business errors (slot taken, invalid phone…) come back with HTTP 200 and ok:false + a message the agent reads.
//
// Secrets (Dashboard -> Edge Functions -> Secrets, or `supabase secrets set`):
//   AGENT_TOOL_SECRET   required. Long random string; Rasen sends it in the x-kifi-key header.
//   RESEND_API_KEY      optional. Enables email confirmations (see BUILD_GUIDE step 9).
//   EMAIL_FROM          optional. e.g. "Kifi Hospital <appointments@yourdomain.com>"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically by Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

type Args = Record<string, unknown>;

const str = (v: unknown): string | null =>
  v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim();
const int = (v: unknown): number | null => {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : null;
};

// Each tool: which database function to call and how to map the agent's argument names.
const TOOLS: Record<string, { rpc: string; params: (a: Args) => Record<string, unknown>; required?: string[] }> = {
  get_date_time: { rpc: "agent_get_date_time", params: () => ({}) },
  list_departments: { rpc: "agent_list_departments", params: () => ({}) },
  find_doctors: {
    rpc: "agent_find_doctors",
    params: (a) => ({ p_department_code: str(a.department_code), p_name: str(a.doctor_name), p_gender: str(a.doctor_gender) }),
  },
  check_availability: {
    rpc: "agent_check_availability",
    params: (a) => ({
      p_department_code: str(a.department_code),
      p_doctor_code: str(a.doctor_code),
      p_date: str(a.date) ?? "earliest",
      p_time_pref: str(a.time_preference) ?? "any",
      p_doctor_gender: str(a.doctor_gender),
      p_limit: int(a.max_options) ?? 3,
    }),
  },
  book_appointment: {
    rpc: "agent_book_appointment",
    required: ["slot_ref", "phone", "patient_name"],
    params: (a) => ({
      p_slot: str(a.slot_ref),
      p_phone: str(a.phone),
      p_patient_name: str(a.patient_name),
      p_patient_age: int(a.patient_age),
      p_patient_gender: str(a.patient_gender),
      p_relation: str(a.relation) ?? "self",
      p_visit_type: str(a.visit_type) ?? "new",
      p_reason: str(a.reason),
      p_email: str(a.email),
      p_call_id: str(a.call_id),
    }),
  },
  find_appointments: {
    rpc: "agent_find_appointments",
    required: ["phone"],
    params: (a) => ({ p_phone: str(a.phone) }),
  },
  cancel_appointment: {
    rpc: "agent_cancel_appointment",
    required: ["booking_code", "phone"],
    params: (a) => ({ p_booking_code: str(a.booking_code), p_phone: str(a.phone), p_reason: str(a.reason) }),
  },
  reschedule_appointment: {
    rpc: "agent_reschedule_appointment",
    required: ["booking_code", "phone", "new_slot_ref"],
    params: (a) => ({
      p_booking_code: str(a.booking_code),
      p_phone: str(a.phone),
      p_new_slot: str(a.new_slot_ref),
      p_call_id: str(a.call_id),
    }),
  },
  record_reminder_response: {
    rpc: "agent_record_reminder",
    required: ["booking_code", "phone", "response"],
    params: (a) => ({ p_booking_code: str(a.booking_code), p_phone: str(a.phone), p_response: str(a.response) }),
  },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// Rasen may send arguments at the top level, or nested (arguments / args / parameters / input), sometimes as a JSON string.
function extractArgs(body: unknown): Args {
  if (!body || typeof body !== "object") return {};
  const b = body as Record<string, unknown>;
  for (const key of ["arguments", "args", "parameters", "input", "tool_input"]) {
    const v = b[key];
    if (typeof v === "string") {
      try { return JSON.parse(v) as Args; } catch { /* ignore */ }
    }
    if (v && typeof v === "object") return v as Args;
  }
  return b as Args;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function sendConfirmationEmail(result: Record<string, unknown>) {
  const key = Deno.env.get("RESEND_API_KEY");
  const to = result.email as string | null;
  if (!key || !to) return;
  const from = Deno.env.get("EMAIL_FROM") ?? "Kifi Hospital <onboarding@resend.dev>";
  const html = `
    <h2>Your appointment at Kifi Multispeciality Hospital</h2>
    <p><b>Booking code:</b> ${result.booking_code}</p>
    <p><b>Patient:</b> ${result.patient_name}<br/>
       <b>Doctor:</b> ${result.doctor_name} (${result.department})<br/>
       <b>When:</b> ${result.date_spoken} at ${result.time}<br/>
       <b>Where:</b> ${result.location}, room ${result.room}</p>
    <p>Please arrive by <b>${result.arrive_by}</b>. Pay <b>Rs ${result.total_payable_at_counter}</b> at the OPD billing counter.
       Your slot is held for 15 minutes after the appointment time.</p>
    <p>To cancel or change, call the hospital with your booking code.</p>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject: `Appointment confirmed – ${result.booking_code}`, html }),
    });
    if (!r.ok) console.error("email failed", r.status, await r.text());
  } catch (e) {
    console.error("email error", e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "GET") return json({ ok: true, tools: Object.keys(TOOLS) });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  // Auth: shared secret from Rasen's tool credentials
  const secret = Deno.env.get("AGENT_TOOL_SECRET") ?? "";
  const given = req.headers.get("x-kifi-key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || !timingSafeEqual(given, secret)) return json({ ok: false, error: "unauthorized" }, 401);

  const tool = new URL(req.url).pathname.split("/").filter(Boolean).pop() ?? "";
  const def = TOOLS[tool];
  if (!def) return json({ ok: false, error: "unknown_tool", message: `Unknown tool '${tool}'` }, 404);

  let body: unknown = {};
  try { body = await req.json(); } catch { body = {}; }
  const args = extractArgs(body);

  const missing = (def.required ?? []).filter((k) => str(args[k]) === null);
  if (missing.length) {
    return json({ ok: false, error: "missing_arguments", message: `Ask the caller for: ${missing.join(", ")}` });
  }

  const started = Date.now();
  const { data, error } = await supabase.rpc(def.rpc, def.params(args));
  console.log(JSON.stringify({ tool, ms: Date.now() - started, ok: !error && (data as { ok?: boolean })?.ok }));

  if (error) {
    console.error(tool, error);
    return json({ ok: false, error: "server_error",
      message: "The booking system had a problem. Apologise and offer to transfer the caller to reception." });
  }

  const result = data as Record<string, unknown>;
  if (result?.ok && (tool === "book_appointment" || tool === "reschedule_appointment")) {
    // Fire and forget; never delays the caller
    sendConfirmationEmail(result);
  }
  return json(result);
});
