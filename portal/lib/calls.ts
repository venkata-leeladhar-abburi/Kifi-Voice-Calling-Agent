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
  booked: "bg-[#dcead0] text-[#2c5519] ring-transparent",
  rescheduled: "bg-[#e3eeee] text-[#2a5654] ring-transparent",
  cancelled: "bg-[#ececea] text-[#585a55] ring-transparent",
  info: "bg-[#e6ebf1] text-[#33506b] ring-transparent",
  emergency: "bg-[#c8372f] text-white ring-transparent",
  transferred: "bg-[#f0e1f1] text-[#633a69] ring-transparent",
  not_connected: "bg-[#f6ecc8] text-[#644d0f] ring-transparent",
};

export function duration(sec: number | null | undefined): string {
  if (!sec && sec !== 0) return "—";
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
