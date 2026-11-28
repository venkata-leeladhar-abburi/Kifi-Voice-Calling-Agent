export type Call = {
  id: string;
  rasen_call_id: string | null;
  direction: string | null;
  agent_name: string | null;
  phone: string | null;
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  status: string | null;
  outcome: string | null;
  summary: string | null;
  transcript: string | null;
  recording_url: string | null;
  appointment_id: string | null;
  raw?: unknown;
  appointments?: { id: string; booking_code: string } | null;
};

export const OUTCOMES = ["booked", "rescheduled", "cancelled", "info", "emergency", "transferred", "not_connected"] as const;

export const OUTCOME_LABEL: Record<string, string> = {
  booked: "Booked", rescheduled: "Rescheduled", cancelled: "Cancelled", info: "Information", emergency: "Emergency",
  transferred: "Transferred", not_connected: "Not connected", dropped: "Dropped",
};

export const OUTCOME_STYLE: Record<string, string> = {
  booked: "bg-green-50 text-green-700 ring-green-600/20",
  rescheduled: "bg-blue-50 text-blue-700 ring-blue-600/20",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-500/20",
  info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  emergency: "bg-red-600 text-white ring-red-700",
  transferred: "bg-violet-50 text-violet-700 ring-violet-600/20",
  not_connected: "bg-amber-50 text-amber-800 ring-amber-600/25",
};

export function duration(sec: number | null | undefined): string {
  if (!sec && sec !== 0) return "—";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
