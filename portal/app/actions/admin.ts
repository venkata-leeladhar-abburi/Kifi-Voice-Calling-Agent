"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/staff";
import { createAdminClient, hasServiceKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/time";

type Result<T = object> = ({ ok: true; message: string } & T) | { ok: false; message: string };

const NO_KEY =
  "This needs the Supabase secret key. Add SUPABASE_SERVICE_ROLE_KEY to portal/.env.local (Supabase → Project Settings → API Keys → secret key), then restart npm run dev.";

function dbMessage(msg: string): string {
  if (/duplicate key|unique/i.test(msg)) return "That already exists.";
  if (/violates check constraint/i.test(msg)) return "One of the values isn't allowed. Check the numbers and times.";
  if (/row-level security|permission denied/i.test(msg)) return "You don't have permission for this.";
  return msg;
}

// ---------------------------------------------------------------- Doctors

export type DoctorInput = {
  full_name: string;
  gender: "M" | "F" | "O" | null;
  department_code: string;
  designation: string;
  qualification: string;
  experience_years: number | null;
  languages: string[];
  consultation_fee: number;
  slot_minutes: number;
  special_interests: string;
  room: string;
};

function cleanDoctor(d: DoctorInput) {
  return {
    full_name: d.full_name.trim(),
    gender: d.gender,
    department_code: d.department_code,
    designation: d.designation.trim() || null,
    qualification: d.qualification.trim() || null,
    experience_years: d.experience_years,
    languages: d.languages.map((l) => l.trim()).filter(Boolean),
    consultation_fee: d.consultation_fee,
    slot_minutes: d.slot_minutes,
    special_interests: d.special_interests.trim() || null,
    room: d.room.trim() || null,
  };
}

function checkDoctor(d: DoctorInput): string | null {
  if (!d.full_name.trim()) return "Enter the doctor's name.";
  if (!d.department_code) return "Choose a department.";
  if (!Number.isInteger(d.consultation_fee) || d.consultation_fee < 0) return "Enter a valid fee.";
  if (!Number.isInteger(d.slot_minutes) || d.slot_minutes < 5 || d.slot_minutes > 120) return "Slot length must be 5 to 120 minutes.";
  return null;
}

export async function createDoctor(input: DoctorInput): Promise<Result<{ id: string }>> {
  await requireAdmin();
  const bad = checkDoctor(input);
  if (bad) return { ok: false, message: bad };
  const supabase = await createClient();
  const { data: last } = await supabase.from("doctors").select("code").like("code", "DOC%").order("code", { ascending: false }).limit(1).maybeSingle();
  const next = (parseInt(last?.code?.replace(/\D/g, "") ?? "0", 10) || 0) + 1;
  const code = `DOC${String(next).padStart(3, "0")}`;
  const { data, error } = await supabase.from("doctors").insert({ ...cleanDoctor(input), code }).select("id").single();
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/admin/doctors");
  return { ok: true, id: data.id, message: `${input.full_name.trim()} added as ${code}. Now set their weekly schedule.` };
}

export async function updateDoctor(id: string, input: DoctorInput): Promise<Result> {
  await requireAdmin();
  const bad = checkDoctor(input);
  if (bad) return { ok: false, message: bad };
  const supabase = await createClient();
  const { error } = await supabase.from("doctors").update(cleanDoctor(input)).eq("id", id);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath(`/admin/doctors/${id}`);
  revalidatePath("/admin/doctors");
  return { ok: true, message: "Profile saved" };
}

/** Upcoming booked appointments for a doctor (optionally within dates), for warnings. */
export async function upcomingForDoctor(doctorId: string, from?: string, to?: string) {
  await requireAdmin();
  const supabase = await createClient();
  let q = supabase
    .from("v_appointments")
    .select("id, booking_code, patient_name, date_label, time_label, appt_date")
    .eq("doctor_id", doctorId)
    .in("status", ["booked", "confirmed"])
    .gte("appt_date", from && from > todayIST() ? from : todayIST());
  if (to) q = q.lte("appt_date", to);
  const { data } = await q.order("appt_date").order("start_time").limit(200);
  return data ?? [];
}

export async function setDoctorActive(id: string, active: boolean): Promise<Result> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("doctors").update({ is_active: active }).eq("id", id);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/admin/doctors");
  revalidatePath(`/admin/doctors/${id}`);
  return { ok: true, message: active ? "Doctor is active. Their future slots are open again." : "Doctor is inactive. Their open future slots are blocked." };
}

export type ScheduleRow = { weekday: number; start_time: string; end_time: string };

export async function saveSchedule(doctorId: string, rows: ScheduleRow[]): Promise<Result> {
  await requireAdmin();
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  for (const r of rows) {
    if (!/^\d{2}:\d{2}/.test(r.start_time) || !/^\d{2}:\d{2}/.test(r.end_time)) return { ok: false, message: "Every row needs a start and end time." };
    if (toMin(r.end_time) <= toMin(r.start_time)) return { ok: false, message: "End time must be after start time." };
  }
  for (let d = 0; d < 7; d++) {
    const day = rows.filter((r) => r.weekday === d).sort((a, b) => toMin(a.start_time) - toMin(b.start_time));
    for (let i = 1; i < day.length; i++) {
      if (toMin(day[i].start_time) < toMin(day[i - 1].end_time)) return { ok: false, message: "Two OPD blocks on the same day overlap." };
    }
  }
  const supabase = await createClient();
  const { error: delErr } = await supabase.from("doctor_schedules").delete().eq("doctor_id", doctorId);
  if (delErr) return { ok: false, message: dbMessage(delErr.message) };
  if (rows.length) {
    const { error } = await supabase.from("doctor_schedules").insert(rows.map((r) => ({ doctor_id: doctorId, weekday: r.weekday, start_time: r.start_time, end_time: r.end_time })));
    if (error) return { ok: false, message: dbMessage(error.message) };
  }
  revalidatePath(`/admin/doctors/${doctorId}`);
  return { ok: true, message: "Weekly schedule saved. Click “Apply to future slots” to rebuild open times." };
}

/**
 * Rebuild a doctor's future OPEN slots from their weekly schedule (and current slot length).
 * Booked slots are never touched. Needs the service-role key (slots can't be deleted by staff, and generate_slots is service-only).
 */
export async function applyScheduleToSlots(doctorId: string): Promise<Result> {
  await requireAdmin();
  if (!hasServiceKey()) return { ok: false, message: NO_KEY };
  const admin = createAdminClient();
  const today = todayIST();

  const { data: open, error } = await admin.from("slots").select("id").eq("doctor_id", doctorId).eq("status", "open").gte("slot_date", today).limit(5000);
  if (error) return { ok: false, message: error.message };
  const ids = (open ?? []).map((s) => s.id);

  // Slots a cancelled/no-show appointment still points to can't be deleted; block them instead.
  const referenced = new Set<string>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await admin.from("appointments").select("slot_id").in("slot_id", ids.slice(i, i + 150));
    (data ?? []).forEach((a) => a.slot_id && referenced.add(a.slot_id));
  }
  const deletable = ids.filter((id) => !referenced.has(id));
  for (let i = 0; i < deletable.length; i += 150) {
    const { error: e } = await admin.from("slots").delete().in("id", deletable.slice(i, i + 150));
    if (e) return { ok: false, message: e.message };
  }
  if (referenced.size) {
    await admin.from("slots").update({ status: "blocked", blocked_reason: "manual" }).in("id", [...referenced]);
  }
  const { data: created, error: genErr } = await admin.rpc("generate_slots", { p_days: 14 });
  if (genErr) return { ok: false, message: genErr.message };

  revalidatePath(`/admin/doctors/${doctorId}`);
  revalidatePath("/schedule");
  return { ok: true, message: `Future slots rebuilt: ${deletable.length} old open slots replaced, ${created ?? 0} new slots created for the next 14 days.` };
}

export async function addLeave(doctorId: string, start: string, end: string, reason: string): Promise<Result> {
  await requireAdmin();
  if (!start || !end) return { ok: false, message: "Pick the first and last day of leave." };
  if (end < start) return { ok: false, message: "The last day must be on or after the first day." };
  const supabase = await createClient();
  const { error } = await supabase.from("doctor_leaves").insert({ doctor_id: doctorId, start_date: start, end_date: end, reason: reason.trim() || null });
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath(`/admin/doctors/${doctorId}`);
  revalidatePath("/schedule");
  return { ok: true, message: "Leave added. Open slots in those days are now blocked." };
}

export async function deleteLeave(doctorId: string, leaveId: number): Promise<Result> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("doctor_leaves").delete().eq("id", leaveId).eq("doctor_id", doctorId);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath(`/admin/doctors/${doctorId}`);
  revalidatePath("/schedule");
  return { ok: true, message: "Leave removed. Those slots are open again." };
}

// ---------------------------------------------------------------- Departments

export type DepartmentInput = {
  name: string; name_hi: string; location: string; slot_minutes: number; sunday_opd: boolean; is_active: boolean;
  description: string; services: string; sort_order: number | null;
};

export async function updateDepartment(code: string, d: DepartmentInput): Promise<Result> {
  await requireAdmin();
  if (!d.name.trim()) return { ok: false, message: "Enter a name." };
  if (!Number.isInteger(d.slot_minutes) || d.slot_minutes < 5 || d.slot_minutes > 120) return { ok: false, message: "Slot length must be 5 to 120 minutes." };
  const supabase = await createClient();
  const { error } = await supabase.from("departments").update({
    name: d.name.trim(), name_hi: d.name_hi.trim() || null, location: d.location.trim() || null, slot_minutes: d.slot_minutes,
    sunday_opd: d.sunday_opd, is_active: d.is_active, description: d.description.trim() || null, services: d.services.trim() || null,
    sort_order: d.sort_order,
  }).eq("code", code);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/admin/departments");
  return { ok: true, message: `${d.name.trim()} saved` };
}

// ---------------------------------------------------------------- Holidays

export async function bookingsOnDate(date: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("v_appointments")
    .select("id, booking_code, patient_name, doctor_name, time_label")
    .eq("appt_date", date)
    .in("status", ["booked", "confirmed"])
    .order("start_time")
    .limit(300);
  return data ?? [];
}

export async function addHoliday(date: string, name: string): Promise<Result> {
  await requireAdmin();
  if (!date || !name.trim()) return { ok: false, message: "Enter the date and the holiday's name." };
  const supabase = await createClient();
  const { error } = await supabase.from("hospital_holidays").insert({ holiday_date: date, name: name.trim() });
  if (error) return { ok: false, message: /duplicate|unique/i.test(error.message) ? "There's already a holiday on that date." : dbMessage(error.message) };
  revalidatePath("/admin/holidays");
  revalidatePath("/schedule");
  return { ok: true, message: "Holiday added. Open slots that day are blocked." };
}

export async function deleteHoliday(date: string): Promise<Result> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("hospital_holidays").delete().eq("holiday_date", date);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/admin/holidays");
  revalidatePath("/schedule");
  return { ok: true, message: "Holiday removed. Slots that day are open again." };
}

// ---------------------------------------------------------------- Settings

export type SettingsInput = {
  name: string; address: string; landmark: string; reception_phone: string; emergency_phone: string; ambulance_phone: string;
  opd_hours: string; registration_fee: number; grace_minutes: number; booking_window_days: number; min_lead_minutes: number;
  max_active_per_phone: number; max_no_shows: number;
};

export async function saveSettings(s: SettingsInput): Promise<Result> {
  await requireAdmin();
  if (!s.name.trim()) return { ok: false, message: "Enter the hospital name." };
  const nums: [keyof SettingsInput, number, number][] = [
    ["registration_fee", 0, 100000], ["grace_minutes", 0, 120], ["booking_window_days", 1, 14],
    ["min_lead_minutes", 0, 1440], ["max_active_per_phone", 1, 20], ["max_no_shows", 1, 20],
  ];
  for (const [k, min, max] of nums) {
    const v = s[k] as number;
    if (!Number.isInteger(v) || v < min || v > max) return { ok: false, message: `${k.replace(/_/g, " ")} must be a whole number from ${min} to ${max}.` };
  }
  const supabase = await createClient();
  const trim = (v: string) => v.trim() || null;
  const { error } = await supabase.from("hospital_settings").update({
    name: s.name.trim(), address: trim(s.address), landmark: trim(s.landmark), reception_phone: trim(s.reception_phone),
    emergency_phone: trim(s.emergency_phone), ambulance_phone: trim(s.ambulance_phone), opd_hours: trim(s.opd_hours),
    registration_fee: s.registration_fee, grace_minutes: s.grace_minutes, booking_window_days: s.booking_window_days,
    min_lead_minutes: s.min_lead_minutes, max_active_per_phone: s.max_active_per_phone, max_no_shows: s.max_no_shows,
    updated_at: new Date().toISOString(),
  }).eq("id", 1);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved. Asha uses them on her next call." };
}

// ---------------------------------------------------------------- Staff

export async function addStaff(input: { email: string; full_name: string; role: "admin" | "reception"; password: string }): Promise<Result> {
  await requireAdmin();
  if (!hasServiceKey()) return { ok: false, message: NO_KEY };
  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Enter a valid email." };
  if (!input.full_name.trim()) return { ok: false, message: "Enter their name." };
  if (input.password.length < 8) return { ok: false, message: "The temporary password needs at least 8 characters." };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email, password: input.password, email_confirm: true, user_metadata: { full_name: input.full_name.trim() } });
  if (error || !data.user) {
    return { ok: false, message: /already|registered|exists/i.test(error?.message ?? "") ? "That email already has an account. Remove it first or use another email." : error?.message ?? "Couldn't create the user." };
  }
  const { error: pErr } = await admin.from("staff_profiles").insert({ user_id: data.user.id, full_name: input.full_name.trim(), email, role: input.role });
  if (pErr) {
    await admin.auth.admin.deleteUser(data.user.id); // don't leave a login with no profile
    return { ok: false, message: pErr.message };
  }
  revalidatePath("/admin/staff");
  return { ok: true, message: `${input.full_name.trim()} can now sign in with ${email} and the temporary password.` };
}

export async function setStaffRole(userId: string, role: "admin" | "reception"): Promise<Result> {
  const me = await requireAdmin();
  if (userId === me.userId && role !== "admin") return { ok: false, message: "You can't remove your own admin role. Ask another admin." };
  const supabase = await createClient();
  const { error } = await supabase.from("staff_profiles").update({ role }).eq("user_id", userId);
  if (error) return { ok: false, message: dbMessage(error.message) };
  revalidatePath("/admin/staff");
  return { ok: true, message: `Role changed to ${role === "admin" ? "Admin" : "Reception"}` };
}

export async function removeStaff(userId: string): Promise<Result> {
  const me = await requireAdmin();
  if (userId === me.userId) return { ok: false, message: "You can't remove yourself." };
  if (!hasServiceKey()) return { ok: false, message: NO_KEY };
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId); // staff_profiles row goes with it (on delete cascade)
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/staff");
  return { ok: true, message: "Access removed. They can no longer sign in." };
}
