"use server";

import { revalidatePath } from "next/cache";
import { formatInTimeZone } from "date-fns-tz";
import { minutesOf, type Status } from "@/lib/appointments";
import { friendlyError, type RpcResult } from "@/lib/errors";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, todayIST } from "@/lib/time";

export type ActionResult = { ok: true; message: string; bookingCode?: string } | { ok: false; message: string };

function refresh(id?: string) {
  revalidatePath("/");
  if (id) revalidatePath(`/appointments/${id}`);
}

export async function setAppointmentStatus(id: string, status: Status, reason?: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_set_status", { p_appointment_id: id, p_status: status, p_reason: reason ?? null });
  if (error) return { ok: false, message: error.message };
  const res = data as RpcResult;
  if (!res?.ok) return { ok: false, message: friendlyError(res) };
  refresh(id);
  return { ok: true, message: res.message ?? "Updated" };
}

export async function rescheduleAppointment(id: string, newSlotId: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_reschedule", { p_appointment_id: id, p_new_slot_id: newSlotId });
  if (error) return { ok: false, message: error.message };
  const res = data as RpcResult;
  if (!res?.ok) return { ok: false, message: friendlyError(res) };
  refresh(id);
  return {
    ok: true,
    bookingCode: String(res.booking_code ?? ""),
    message: `Moved to ${res.date_spoken ?? res.date} at ${res.time}. New code ${res.booking_code}.`,
  };
}

export async function saveAppointmentNotes(id: string, notes: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").update({ notes: notes.trim() || null }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  refresh(id);
  return { ok: true, message: "Notes saved" };
}

export type OpenSlot = { id: string; start_time: string; doctor_id: string; doctor_name: string; doctor_code: string; room: string | null; gender: "M" | "F" | "O" | null };

/** Open slots for a department on a date, hiding past and too-soon times today. */
export async function getOpenSlots(departmentCode: string, date: string): Promise<{ ok: true; slots: OpenSlot[] } | { ok: false; message: string }> {
  await requireStaff();
  const supabase = await createClient();
  const [{ data, error }, { data: settings }] = await Promise.all([
    supabase
      .from("slots")
      .select("id, start_time, doctor_id, doctors!inner(full_name, code, room, gender, department_code, is_active)")
      .eq("slot_date", date)
      .eq("status", "open")
      .eq("doctors.department_code", departmentCode)
      .eq("doctors.is_active", true)
      .order("start_time"),
    supabase.from("hospital_settings").select("min_lead_minutes").eq("id", 1).maybeSingle(),
  ]);
  if (error) return { ok: false, message: error.message };

  const isToday = date === todayIST();
  const earliest = isToday
    ? minutesOf(formatInTimeZone(new Date(), TZ, "HH:mm")) + (settings?.min_lead_minutes ?? 60)
    : -1;

  type Doc = { full_name: string; code: string; room: string | null; gender: "M" | "F" | "O" | null };
  type Row = { id: string; start_time: string; doctor_id: string; doctors: Doc | Doc[] };
  const slots = ((data ?? []) as Row[])
    .filter((s) => minutesOf(s.start_time) >= earliest)
    .map((s) => {
      const d = Array.isArray(s.doctors) ? s.doctors[0] : s.doctors;
      return { id: s.id, start_time: s.start_time, doctor_id: s.doctor_id, doctor_name: d.full_name, doctor_code: d.code, room: d.room, gender: d.gender };
    });
  return { ok: true, slots };
}
