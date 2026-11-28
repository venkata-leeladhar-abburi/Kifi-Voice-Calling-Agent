"use server";

import { revalidatePath } from "next/cache";
import { friendlyError, type RpcResult } from "@/lib/errors";
import { tenDigits } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/time";

export type BookingSlip = {
  appointment_id: string;
  booking_code: string;
  patient_name: string;
  doctor_name: string;
  department: string;
  date_spoken: string;
  time: string;
  arrive_by: string;
  location: string | null;
  room: string | null;
  consultation_fee: number;
  registration_fee: number;
  total_payable_at_counter: number;
};

export type BookInput = {
  slotId: string;
  phone: string;
  patientName: string;
  patientAge: number | null;
  patientGender: "M" | "F" | "O" | null;
  relation: string;
  visitType: "new" | "follow_up";
  reason: string;
  email: string;
};

export async function bookSlot(input: BookInput): Promise<{ ok: true; slip: BookingSlip } | { ok: false; code?: string; message: string }> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_book_appointment", {
    p_slot_id: input.slotId,
    p_phone: input.phone,
    p_patient_name: input.patientName,
    p_patient_age: input.patientAge,
    p_patient_gender: input.patientGender,
    p_relation: input.relation,
    p_visit_type: input.visitType,
    p_reason: input.reason.trim() || null,
    p_email: input.email.trim() || null,
  });
  if (error) return { ok: false, message: error.message };
  const res = data as RpcResult;
  if (!res?.ok) return { ok: false, code: res?.error, message: friendlyError(res) };
  revalidatePath("/");
  revalidatePath("/schedule");
  return { ok: true, slip: res as unknown as BookingSlip };
}

export type WalkInInput = {
  doctorCode: string;
  phone: string;
  patientName: string;
  patientAge: number | null;
  patientGender: "M" | "F" | "O" | null;
  reason: string;
};

export async function addWalkIn(input: WalkInInput): Promise<{ ok: true; bookingCode: string } | { ok: false; message: string }> {
  await requireStaff();
  if (!input.patientName.trim()) return { ok: false, message: "Enter the patient's name." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_add_walk_in", {
    p_doctor_code: input.doctorCode,
    p_phone: input.phone,
    p_patient_name: input.patientName,
    p_patient_age: input.patientAge,
    p_patient_gender: input.patientGender,
    p_reason: input.reason.trim() || null,
  });
  if (error) return { ok: false, message: error.message };
  const res = data as RpcResult;
  if (!res?.ok) return { ok: false, message: res?.error === "doctor_not_found" ? "That doctor isn't active." : friendlyError(res) };
  revalidatePath("/");
  revalidatePath("/walk-in");
  return { ok: true, bookingCode: String(res.booking_code) };
}

export type PatientLookup = {
  patient: { id: string; full_name: string | null; email: string | null; no_show_count: number; booking_paused: boolean } | null;
  upcoming: { id: string; booking_code: string; patient_name: string; doctor_name: string; date_label: string; time_label: string }[];
};

/** Existing patient and their upcoming appointments for a 10-digit mobile number. */
export async function lookupPatient(phone: string): Promise<PatientLookup> {
  await requireStaff();
  const ten = tenDigits(phone);
  if (!ten) return { patient: null, upcoming: [] };
  const e164 = `+91${ten}`;
  const supabase = await createClient();
  const [patient, upcoming] = await Promise.all([
    supabase.from("patients").select("id, full_name, email, no_show_count, booking_paused").eq("phone", e164).maybeSingle(),
    supabase
      .from("v_appointments")
      .select("id, booking_code, patient_name, doctor_name, date_label, time_label")
      .eq("phone", e164)
      .gte("appt_date", todayIST())
      .in("status", ["booked", "confirmed"])
      .order("appt_date")
      .order("start_time")
      .limit(5),
  ]);
  return { patient: patient.data ?? null, upcoming: upcoming.data ?? [] };
}

/** Manually block an open slot, or unblock a manually blocked one. Leaves/holidays are managed elsewhere. */
export async function setSlotBlocked(slotId: string, blocked: boolean): Promise<{ ok: boolean; message: string }> {
  await requireStaff();
  const supabase = await createClient();
  const q = blocked
    ? supabase.from("slots").update({ status: "blocked", blocked_reason: "manual" }).eq("id", slotId).eq("status", "open")
    : supabase.from("slots").update({ status: "open", blocked_reason: null }).eq("id", slotId).eq("status", "blocked").eq("blocked_reason", "manual");
  const { data, error } = await q.select("id");
  if (error) return { ok: false, message: error.message };
  if (!data?.length) {
    return { ok: false, message: blocked ? "This slot isn't open any more. Refresh the page." : "Only slots blocked by hand can be unblocked here." };
  }
  revalidatePath("/schedule");
  return { ok: true, message: blocked ? "Slot blocked" : "Slot reopened" };
}
