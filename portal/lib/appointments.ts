// Appointment types and the status rules. ALLOWED mirrors staff_set_status in 002_functions.sql exactly.

export type Status = "booked" | "confirmed" | "arrived" | "in_consultation" | "completed" | "no_show" | "cancelled" | "rescheduled";
export type Source = "voice_agent" | "reception" | "walk_in" | "portal";
export type ReminderStatus = "pending" | "confirmed" | "declined" | "no_answer" | "not_needed";

/** One row of v_appointments (the columns the portal uses). */
export type Appointment = {
  id: string;
  booking_code: string;
  patient_id: string;
  patient_name: string;
  patient_age: number | null;
  patient_gender: "M" | "F" | "O" | null;
  relation: string;
  phone: string;
  email: string | null;
  doctor_id: string;
  doctor_name: string;
  doctor_code: string;
  department_code: string;
  department_name: string;
  room: string | null;
  consultation_fee: number;
  slot_id: string | null;
  appt_date: string; // YYYY-MM-DD (IST)
  start_time: string; // HH:MM:SS (IST)
  end_time: string;
  time_label: string; // "10:30 AM"
  date_label: string; // "Monday, 16 November"
  visit_type: "new" | "follow_up";
  reason: string | null;
  status: Status;
  source: Source;
  reminder_status: ReminderStatus;
  rasen_call_id: string | null;
  notes: string | null;
  arrived_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  rescheduled_from: string | null;
  created_at: string;
  updated_at: string;
};

export const APPOINTMENT_COLUMNS =
  "id, booking_code, patient_id, patient_name, patient_age, patient_gender, relation, phone, email, doctor_id, doctor_name, doctor_code, department_code, department_name, room, consultation_fee, slot_id, appt_date, start_time, end_time, time_label, date_label, visit_type, reason, status, source, reminder_status, rasen_call_id, notes, arrived_at, cancelled_at, cancel_reason, rescheduled_from, created_at, updated_at";

export const STATUS_LABEL: Record<Status, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  arrived: "Arrived",
  in_consultation: "In consultation",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
};

export const SOURCE_LABEL: Record<Source, string> = {
  voice_agent: "Asha (AI)",
  reception: "Reception",
  walk_in: "Walk-in",
  portal: "Portal",
};

export const REMINDER_LABEL: Record<ReminderStatus, string> = {
  pending: "Reminder pending",
  confirmed: "Reminder: coming",
  declined: "Reminder: not coming",
  no_answer: "Reminder: no answer",
  not_needed: "No reminder",
};

export const RELATION_LABEL: Record<string, string> = {
  self: "Self", child: "Child", parent: "Parent", spouse: "Spouse", other: "Other",
};

export const GENDER_LABEL = { M: "Male", F: "Female", O: "Other" } as const;

/** Status changes the database allows (staff_set_status). */
export const ALLOWED: Record<Status, Status[]> = {
  booked: ["confirmed", "arrived", "cancelled", "no_show"],
  confirmed: ["arrived", "cancelled", "no_show"],
  arrived: ["in_consultation", "completed", "booked"],
  in_consultation: ["completed"],
  no_show: ["arrived"],
  completed: [],
  cancelled: [],
  rescheduled: [],
};

export function canMoveTo(from: Status, to: Status): boolean {
  return ALLOWED[from].includes(to);
}

export function canReschedule(a: Pick<Appointment, "status">): boolean {
  return a.status === "booked" || a.status === "confirmed";
}

/** Booked/confirmed, start time passed, still inside the grace window. */
export function isWaiting(a: Pick<Appointment, "status" | "appt_date" | "start_time">, nowMinutesIST: number, todayIST: string, graceMinutes: number): boolean {
  if (a.status !== "booked" && a.status !== "confirmed") return false;
  if (a.appt_date !== todayIST) return false;
  const start = minutesOf(a.start_time);
  return nowMinutesIST >= start && nowMinutesIST <= start + graceMinutes;
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** "34 y · Male · Self" */
export function patientLine(a: Pick<Appointment, "patient_age" | "patient_gender" | "relation">): string {
  return [
    a.patient_age != null ? `${a.patient_age} y` : null,
    a.patient_gender ? GENDER_LABEL[a.patient_gender] : null,
    RELATION_LABEL[a.relation] ?? a.relation,
  ].filter(Boolean).join(" · ");
}

export function actorLabel(actor: string | null): string {
  if (!actor) return "Unknown";
  if (actor === "voice_agent") return "Asha (AI)";
  if (actor === "system") return "System (automatic)";
  if (actor === "reception") return "Reception";
  if (actor === "walk_in") return "Reception (walk-in)";
  if (actor === "portal") return "Portal";
  return actor;
}
