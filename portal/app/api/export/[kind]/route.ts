// Downloads: /api/export/appointments (Excel, uses the Appointments page filters) and
// /api/export/reminders (CSV in the exact column order the Rasen reminder campaign expects).
import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { appointmentsQuery, parseApptFilters } from "@/lib/appointment-query";
import { GENDER_LABEL, RELATION_LABEL, SOURCE_LABEL, STATUS_LABEL, type Appointment } from "@/lib/appointments";
import { formatPhone } from "@/lib/phone";
import { getStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { fillDays, parseRange, pct, type ReportSummary } from "@/lib/report";
import { addDays, formatStampIST, todayIST } from "@/lib/time";

export const dynamic = "force-dynamic";

const MAX_ROWS = 10_000;
const CHUNK = 1000; // the API returns at most 1000 rows per request

export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const staff = await getStaff();
  if (!staff) return NextResponse.json({ error: "Not signed in as staff" }, { status: 401 });
  const { kind } = await params;
  if (kind === "appointments") return exportAppointments(request);
  if (kind === "reminders") return exportReminders();
  if (kind === "report") return exportReport(request);
  return NextResponse.json({ error: "Unknown export" }, { status: 404 });
}

async function exportAppointments(request: NextRequest) {
  const supabase = await createClient();
  const f = parseApptFilters(request.nextUrl.searchParams);
  const rows: Appointment[] = [];
  for (let start = 0; start < MAX_ROWS; start += CHUNK) {
    const { data, error } = await appointmentsQuery(supabase, f).range(start, start + CHUNK - 1);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...((data ?? []) as unknown as Appointment[]));
    if (!data || data.length < CHUNK) break;
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Kifi Staff Portal";
  const ws = wb.addWorksheet("Appointments", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Date", key: "date", width: 12 },
    { header: "Time", key: "time", width: 10 },
    { header: "Booking code", key: "code", width: 14 },
    { header: "Patient", key: "patient", width: 24 },
    { header: "Age", key: "age", width: 6 },
    { header: "Gender", key: "gender", width: 9 },
    { header: "Relation", key: "relation", width: 10 },
    { header: "Phone", key: "phone", width: 17 },
    { header: "Doctor", key: "doctor", width: 26 },
    { header: "Department", key: "department", width: 20 },
    { header: "Visit", key: "visit", width: 10 },
    { header: "Status", key: "status", width: 15 },
    { header: "Source", key: "source", width: 12 },
    { header: "Reminder", key: "reminder", width: 12 },
    { header: "Reason", key: "reason", width: 36 },
    { header: "Notes", key: "notes", width: 30 },
    { header: "Booked at (IST)", key: "created", width: 18 },
  ];
  for (const a of rows) {
    ws.addRow({
      date: a.appt_date,
      time: a.time_label,
      code: a.booking_code,
      patient: a.patient_name,
      age: a.patient_age ?? "",
      gender: a.patient_gender ? GENDER_LABEL[a.patient_gender] : "",
      relation: RELATION_LABEL[a.relation] ?? a.relation,
      phone: formatPhone(a.phone),
      doctor: a.doctor_name,
      department: a.department_name,
      visit: a.visit_type === "new" ? "New" : "Follow-up",
      status: STATUS_LABEL[a.status],
      source: SOURCE_LABEL[a.source],
      reminder: a.reminder_status,
      reason: a.reason ?? "",
      notes: a.notes ?? "",
      created: formatStampIST(a.created_at),
    });
  }
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  ws.autoFilter = { from: "A1", to: "Q1" };

  const buffer = await wb.xlsx.writeBuffer();
  const name = f.allDates ? `kifi-appointments-search.xlsx` : `kifi-appointments-${f.from}-to-${f.to}.xlsx`;
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}

const REMINDER_COLUMNS = ["phone", "patient_name", "doctor_name", "department", "appointment_day", "appointment_time", "booking_code", "booking_code_spoken"] as const;

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function exportReminders() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("v_reminders_due").select(REMINDER_COLUMNS.join(",")).limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const lines = [REMINDER_COLUMNS.join(","), ...((data ?? []) as unknown as Record<string, unknown>[]).map((r) => REMINDER_COLUMNS.map((c) => csvCell(r[c])).join(","))];
  // Plain UTF-8 without a byte-order mark, so the first header is exactly "phone" for Rasen.
  return new NextResponse(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kifi-reminders-${addDays(todayIST(), 1)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

async function exportReport(request: NextRequest) {
  const { from, to } = parseRange({ from: request.nextUrl.searchParams.get("from"), to: request.nextUrl.searchParams.get("to") });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_summary", { p_from: from, p_to: to });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "No data" }, { status: 500 });
  const r = data as ReportSummary;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Kifi Staff Portal";
  const sheet = (name: string, columns: { header: string; key: string; width: number }[], rows: Record<string, unknown>[]) => {
    const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = columns;
    rows.forEach((row) => ws.addRow(row));
    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  };

  const kept = r.total - r.cancelled;
  sheet("Summary", [{ header: "Measure", key: "m", width: 28 }, { header: "Value", key: "v", width: 16 }], [
    { m: "From", v: from }, { m: "To", v: to },
    { m: "Total bookings", v: r.total }, { m: "Booked by Asha (AI)", v: r.by_ai }, { m: "Booked by Asha %", v: pct(r.by_ai, r.total) },
    { m: "Completed", v: r.completed }, { m: "No-shows", v: r.no_shows }, { m: "No-show rate %", v: pct(r.no_shows, kept) },
    { m: "Cancellations", v: r.cancelled }, { m: "Calls handled", v: r.calls }, { m: "Average call (seconds)", v: r.avg_call_sec },
    { m: "Emergencies detected", v: r.emergencies },
  ]);
  sheet("Bookings per day", [
    { header: "Date", key: "day", width: 12 }, { header: "Asha (AI)", key: "ai", width: 12 },
    { header: "Reception", key: "reception", width: 12 }, { header: "Walk-in", key: "walk_in", width: 12 },
  ], fillDays(r.per_day, from, to));
  sheet("By department", [
    { header: "Department", key: "department", width: 26 }, { header: "Bookings", key: "total", width: 12 },
    { header: "No-shows", key: "no_shows", width: 12 }, { header: "No-show rate %", key: "rate", width: 16 },
  ], r.by_department.map((d) => ({ ...d, rate: pct(d.no_shows, d.total) })));
  sheet("By hour", [{ header: "Hour (24h)", key: "hour", width: 12 }, { header: "Appointments", key: "total", width: 14 }], r.by_hour);
  sheet("Calls by outcome", [{ header: "Outcome", key: "outcome", width: 18 }, { header: "Calls", key: "total", width: 10 }], r.calls_by_outcome);

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="kifi-report-${from}-to-${to}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
