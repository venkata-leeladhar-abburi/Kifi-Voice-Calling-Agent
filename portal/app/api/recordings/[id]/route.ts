// Plays a call recording to signed-in staff, streamed from Rasen through this server.
// GET /api/recordings/<call_logs id>            → audio (supports Range, so the player can seek)
// GET /api/recordings/<call_logs id>?probe=1    → JSON { ok } / { ok:false, reason } without downloading the audio
// GET /api/recordings/<call_logs id>?download=1 → same audio as a file download
//
// Why a proxy: recordings are patient conversations. The Rasen API key (RASEN_API_KEY, needs `calls.read`) stays on
// the server, the browser never sees a Rasen link, and only staff who can see the call (RLS on call_logs) can play it.
// Rasen: GET https://api.rasen.ai/v1/calls/{call_id}/recording → the stored OGG Vorbis file (16 kHz stereo:
// caller left, agent right), 206 for a byte range, 404 when there is no servable recording.
import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const RASEN_API = "https://api.rasen.ai/v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const fail = (status: number, reason: string, message: string, extra: HeadersInit = {}) =>
  NextResponse.json({ ok: false, reason, message }, { status, headers: { "Cache-Control": "no-store", ...extra } });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  if (!staff) return fail(401, "signed_out", "Sign in as staff to play recordings.");

  const { id } = await params;
  if (!UUID.test(id)) return fail(404, "not_found", "Call not found.");

  // Look the call up as the signed-in user, so Row Level Security decides who may hear it.
  const supabase = await createClient();
  const { data: call } = await supabase.from("call_logs").select("rasen_call_id, started_at").eq("id", id).maybeSingle();
  if (!call?.rasen_call_id) return fail(404, "not_found", "Call not found.");

  const key = process.env.RASEN_API_KEY;
  if (!key) {
    return fail(503, "not_configured", "Recordings aren't set up yet. An admin needs to add RASEN_API_KEY to the portal's settings.");
  }

  const probe = request.nextUrl.searchParams.has("probe");
  const range = probe ? "bytes=0-0" : request.headers.get("range");
  // Give up if Rasen hasn't started answering within 15 s (normally ~0.3 s). The timer stops once headers arrive,
  // so a long recording can still stream for as long as it needs.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  let upstream: Response;
  try {
    upstream = await fetch(`${RASEN_API}/calls/${encodeURIComponent(call.rasen_call_id)}/recording`, {
      headers: { Authorization: `Bearer ${key}`, ...(range ? { Range: range } : {}) },
      cache: "no-store",
      signal: controller.signal,
    });
  } catch {
    return fail(504, "unreachable", "Rasen didn't answer in time. Check the internet connection and try again.");
  } finally {
    clearTimeout(timer);
  }
  // Always finish reading small bodies we don't pass on. (Next.js keeps a copy of every fetch; cancelling a body
  // instead of reading it can stall the request for minutes. That was the "takes forever to play" bug.)
  const drain = () => upstream.arrayBuffer().catch(() => undefined);

  if (upstream.status === 404) {
    await drain();
    return fail(404, "no_recording", "No recording for this call yet. Rasen may still be processing it, or the call wasn't recorded.");
  }
  if (upstream.status === 401 || upstream.status === 403) {
    console.error("rasen recording auth failed", upstream.status, await upstream.text().catch(() => ""));
    return fail(502, "key_rejected", "Rasen rejected the API key. It may be expired, or it needs the calls.read permission.");
  }
  if (upstream.status === 429) {
    await drain();
    return fail(429, "rate_limited", "Too many recording requests. Wait a minute and try again.", { "Retry-After": upstream.headers.get("retry-after") ?? "30" });
  }
  if (upstream.status === 416) {
    await drain();
    return new NextResponse(null, { status: 416, headers: { "Content-Range": upstream.headers.get("content-range") ?? "" } });
  }
  if (upstream.status !== 200 && upstream.status !== 206) {
    await drain();
    return fail(502, "rasen_error", `Rasen couldn't send the recording (status ${upstream.status}). Try again shortly.`);
  }

  if (probe) {
    await drain(); // the probe asked for 1 byte; read it rather than cancel
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  // Simple access log (Edge/Vercel server logs): who listened to which call.
  console.info("recording played", JSON.stringify({ by: staff.email, call: id, range: range ?? "full" }));

  const type = upstream.headers.get("content-type");
  const date = call.started_at ? String(call.started_at).slice(0, 10) : "call";
  const disposition = request.nextUrl.searchParams.has("download") ? "attachment" : "inline";
  const headers = new Headers({
    "Content-Type": type && type !== "application/octet-stream" ? type : "audio/ogg",
    "Content-Disposition": `${disposition}; filename="kifi-call-${date}.ogg"`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const h of ["content-length", "content-range"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new NextResponse(upstream.body, { status: upstream.status, headers });
}
