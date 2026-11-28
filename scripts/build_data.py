"""Generates the master-data workbook, SQL seed and knowledge-base files from data.py."""
import sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

sys.path.insert(0, str(Path(__file__).parent))
from data import (HOSPITAL, FACILITIES, DEPARTMENTS, DOCTORS, SCHEDULES, LEAVES, HOLIDAYS,
                  SYMPTOMS, RED_FLAGS, FAQS, BOOKING_POLICY)

OUT = Path(sys.argv[1])
DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
dept_name = {d[0]: d[1] for d in DEPARTMENTS}
doc_by_code = {d["code"]: d for d in DOCTORS}

HEAD_FILL = PatternFill("solid", fgColor="1F4E5A")
HEAD_FONT = Font(bold=True, color="FFFFFF")
THIN = Side(style="thin", color="D0D7DE")


def fmt12(t):
    h, m = map(int, t.split(":"))
    suf = "AM" if h < 12 else "PM"
    h12 = h % 12 or 12
    return f"{h12}:{m:02d} {suf}"


def add_sheet(wb, title, headers, rows, widths=None, note=None):
    ws = wb.create_sheet(title)
    r0 = 1
    if note:
        ws.cell(row=1, column=1, value=note).font = Font(italic=True, color="555555")
        r0 = 3
    for c, h in enumerate(headers, 1):
        cell = ws.cell(row=r0, column=c, value=h)
        cell.fill, cell.font = HEAD_FILL, HEAD_FONT
        cell.alignment = Alignment(vertical="center", wrap_text=True)
    for r, row in enumerate(rows, r0 + 1):
        for c, v in enumerate(row, 1):
            cell = ws.cell(row=r, column=c, value=v)
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            cell.border = Border(bottom=THIN)
    ws.freeze_panes = ws.cell(row=r0 + 1, column=1)
    ws.auto_filter.ref = f"A{r0}:{get_column_letter(len(headers))}{r0 + max(len(rows), 1)}"
    for i, w in enumerate(widths or [20] * len(headers), 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    return ws


def schedule_text(code):
    rows = [s for s in SCHEDULES if s["doctor_code"] == code]
    by_time = {}
    for s in rows:
        by_time.setdefault((s["start_time"], s["end_time"]), []).append(s["weekday"])
    parts = []
    for (st, en), days in sorted(by_time.items(), key=lambda x: (min(x[1]) if min(x[1]) else 7, x[0])):
        days = sorted(days)
        names = ", ".join(DAYS[d][:3] for d in days)
        if days == [1, 2, 3, 4, 5, 6]:
            names = "Mon-Sat"
        parts.append(f"{names} {fmt12(st)}-{fmt12(en)}")
    return "; ".join(parts)


# ---------------- Workbook ----------------
def build_workbook(path):
    wb = Workbook()
    ws = wb.active
    ws.title = "README"
    lines = [
        ("Kifi Multispeciality Hospital — master data (FICTIONAL, for demo)", True),
        ("", False),
        ("This workbook is the single source of truth for the demo hospital. The Supabase seed (002_seed.sql) and the", False),
        ("Rasen knowledge-base files are generated from the same data, so change data here only if you also regenerate them.", False),
        ("", False),
        ("Sheets", True),
        ("Hospital — profile, timings, contacts, fees", False),
        ("Facilities — services and where they are", False),
        ("Departments — 20 departments, slot length, Sunday OPD", False),
        ("Doctors — 58 doctors with fees, qualifications, languages, rooms", False),
        ("Schedules — weekly OPD hours per doctor (one row per day block)", False),
        ("Leaves / Holidays — dates when slots are not created", False),
        ("Symptom_Map — what callers say -> which department (NOT a diagnosis)", False),
        ("Red_Flags — symptoms that must go to Emergency", False),
        ("FAQs — answers the agent can give", False),
        ("Booking_Policy — the rules the agent and the portal follow", False),
        ("", False),
        ("All phone numbers are placeholders. Fees are realistic for Hyderabad corporate hospitals but are demo values.", False),
    ]
    for i, (t, b) in enumerate(lines, 1):
        ws.cell(row=i, column=1, value=t).font = Font(bold=b, size=14 if i == 1 else 11)
    ws.column_dimensions["A"].width = 110

    add_sheet(wb, "Hospital", ["Field", "Value"], [(k, str(v)) for k, v in HOSPITAL.items()], [24, 100])
    add_sheet(wb, "Facilities", ["Facility", "Details", "Location"], FACILITIES, [26, 70, 22])
    add_sheet(wb, "Departments",
              ["Code", "Department", "Hindi name", "Location", "Slot (min)", "Sunday OPD", "What it treats", "Common services", "Doctors"],
              [(d[0], d[1], d[2], d[3], d[4], "Yes" if d[5] else "No", d[6], d[7],
                sum(1 for x in DOCTORS if x["department_code"] == d[0])) for d in DEPARTMENTS],
              [7, 30, 26, 20, 9, 10, 40, 50, 8])
    add_sheet(wb, "Doctors",
              ["Code", "Name", "Gender", "Dept code", "Department", "Designation", "Qualification", "Experience (yrs)",
               "Languages", "Fee (Rs)", "Slot (min)", "Special interest", "Room", "OPD schedule"],
              [(d["code"], d["full_name"], d["gender"], d["department_code"], dept_name[d["department_code"]],
                d["designation"], d["qualification"], d["experience_years"], ", ".join(d["languages"]),
                d["consultation_fee"], d["slot_minutes"], d["special_interests"], d["room"], schedule_text(d["code"]))
               for d in DOCTORS],
              [8, 30, 7, 8, 26, 30, 36, 10, 26, 8, 8, 28, 8, 60])
    add_sheet(wb, "Schedules", ["Doctor code", "Doctor", "Weekday no. (0=Sun)", "Day", "Start", "End"],
              [(s["doctor_code"], doc_by_code[s["doctor_code"]]["full_name"], s["weekday"], DAYS[s["weekday"]],
                s["start_time"], s["end_time"]) for s in SCHEDULES],
              [12, 30, 12, 12, 10, 10])
    add_sheet(wb, "Leaves", ["Doctor code", "Doctor", "From", "To", "Reason"],
              [(c, doc_by_code[c]["full_name"], f, t, r) for c, f, t, r in LEAVES], [12, 30, 12, 12, 20])
    add_sheet(wb, "Holidays", ["Date", "Holiday"], HOLIDAYS, [14, 30],
              note="OPD closed on these dates (emergency open). Demo values — confirm with the real hospital.")
    add_sheet(wb, "Symptom_Map", ["Symptom (English)", "How callers say it", "Dept code", "Department", "Guidance / when it is urgent"],
              [(s[0], s[1], s[2], dept_name[s[2]], s[4]) for s in SYMPTOMS], [42, 45, 8, 28, 60],
              note="Routing only. The agent says 'this is usually seen by…' — it never names a disease or gives treatment.")
    add_sheet(wb, "Red_Flags", ["Red flag (English)", "How callers may say it", "Action"],
              [(r[0], r[1], "Tell caller to go to Kifi Emergency now or call 108/112; give emergency number; transfer to emergency desk") for r in RED_FLAGS],
              [70, 50, 60])
    add_sheet(wb, "FAQs", ["Question", "Answer"], FAQS, [45, 100])
    add_sheet(wb, "Booking_Policy", ["Rule", "Detail"], BOOKING_POLICY, [22, 110])
    wb.save(path)


# ---------------- SQL seed ----------------
def q(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        return "array[" + ",".join(q(x) for x in v) + "]::text[]"
    return "'" + str(v).replace("'", "''") + "'"


def build_seed(path):
    out = ["-- Generated from gen/data.py. Demo data for the fictional Kifi Multispeciality Hospital.",
           "-- Safe to re-run: clears the reference tables first (appointments, patients and call logs are kept).",
           "begin;",
           "delete from public.doctor_schedules; delete from public.doctor_leaves; delete from public.symptom_map;",
           "delete from public.hospital_holidays;",
           ""]
    h = HOSPITAL
    out.append(
        "insert into public.hospital_settings (id, name, address, landmark, reception_phone, emergency_phone, ambulance_phone, "
        "opd_hours, registration_fee, timezone, grace_minutes, booking_window_days, min_lead_minutes, max_active_per_phone, max_no_shows) values "
        f"(1, {q(h['name'])}, {q(h['address'])}, {q(h['landmark'])}, {q(h['reception_phone'])}, {q(h['emergency_phone'])}, "
        f"{q(h['ambulance_phone'])}, {q(h['opd_hours_weekday'] + '; ' + h['opd_hours_sunday'])}, {h['registration_fee']}, "
        "'Asia/Kolkata', 15, 14, 60, 3, 3) on conflict (id) do update set name = excluded.name, address = excluded.address, "
        "landmark = excluded.landmark, reception_phone = excluded.reception_phone, emergency_phone = excluded.emergency_phone, "
        "ambulance_phone = excluded.ambulance_phone, opd_hours = excluded.opd_hours, registration_fee = excluded.registration_fee;")
    out.append("")
    for i, d in enumerate(DEPARTMENTS, 1):
        out.append("insert into public.departments (code, name, name_hi, location, slot_minutes, sunday_opd, description, services, sort_order) values "
                   f"({q(d[0])}, {q(d[1])}, {q(d[2])}, {q(d[3])}, {d[4]}, {q(d[5])}, {q(d[6])}, {q(d[7])}, {i}) "
                   "on conflict (code) do update set name = excluded.name, name_hi = excluded.name_hi, location = excluded.location, "
                   "slot_minutes = excluded.slot_minutes, sunday_opd = excluded.sunday_opd, description = excluded.description, "
                   "services = excluded.services, sort_order = excluded.sort_order;")
    out.append("")
    for d in DOCTORS:
        out.append("insert into public.doctors (code, full_name, gender, department_code, designation, qualification, experience_years, "
                   "languages, consultation_fee, slot_minutes, special_interests, room) values "
                   f"({q(d['code'])}, {q(d['full_name'])}, {q(d['gender'])}, {q(d['department_code'])}, {q(d['designation'])}, "
                   f"{q(d['qualification'])}, {d['experience_years']}, {q(d['languages'])}, {d['consultation_fee']}, {d['slot_minutes']}, "
                   f"{q(d['special_interests'])}, {q(d['room'])}) on conflict (code) do update set full_name = excluded.full_name, "
                   "gender = excluded.gender, department_code = excluded.department_code, designation = excluded.designation, "
                   "qualification = excluded.qualification, experience_years = excluded.experience_years, languages = excluded.languages, "
                   "consultation_fee = excluded.consultation_fee, slot_minutes = excluded.slot_minutes, "
                   "special_interests = excluded.special_interests, room = excluded.room;")
    out.append("")
    for s in SCHEDULES:
        out.append("insert into public.doctor_schedules (doctor_id, weekday, start_time, end_time) "
                   f"select id, {s['weekday']}, {q(s['start_time'])}, {q(s['end_time'])} from public.doctors where code = {q(s['doctor_code'])};")
    out.append("")
    for c, f, t, r in LEAVES:
        out.append("insert into public.doctor_leaves (doctor_id, start_date, end_date, reason) "
                   f"select id, {q(f)}, {q(t)}, {q(r)} from public.doctors where code = {q(c)};")
    for dt, name in HOLIDAYS:
        out.append(f"insert into public.hospital_holidays (holiday_date, name) values ({q(dt)}, {q(name)});")
    out.append("")
    for s in SYMPTOMS:
        out.append("insert into public.symptom_map (symptom_en, phrases_hi, department_code, is_red_flag, guidance) values "
                   f"({q(s[0])}, {q(s[1])}, {q(s[2])}, false, {q(s[4])});")
    for r in RED_FLAGS:
        out.append("insert into public.symptom_map (symptom_en, phrases_hi, department_code, is_red_flag, guidance) values "
                   f"({q(r[0])}, {q(r[1])}, null, true, 'Emergency: go to Kifi Emergency now or call 108/112.');")
    out.append("")
    out.append("-- Create bookable slots for the next 14 days")
    out.append("select public.generate_slots(14);")
    out.append("commit;")
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


# ---------------- Knowledge base ----------------
def build_kb(kb):
    kb.mkdir(parents=True, exist_ok=True)
    h = HOSPITAL
    fac = "\n".join(f"- **{n}** ({loc}): {d}" for n, d, loc in FACILITIES)
    (kb / "01_hospital_info.md").write_text(f"""# {h['name']} — hospital information

{h['name']} is a {h['beds']}-bed multispeciality hospital in Hyderabad with {h['icu_beds']} ICU beds.

## Address and contact
- Address: {h['address']}
- Landmark: {h['landmark']}
- Reception: {h['reception_phone']}
- Emergency (24x7): {h['emergency_phone']}
- Ambulance (24x7): {h['ambulance_phone']}
- National emergency numbers: {h['national_emergency']}
- Email: {h['email']}

## Timings
- OPD: {h['opd_hours_weekday']}
- Sunday OPD: {h['opd_hours_sunday']}
- Doctors' break: {h['opd_lunch']}
- Emergency: {h['emergency_hours']}
- Pharmacy: {h['pharmacy_hours']}
- Laboratory: {h['lab_hours']}
- Radiology: {h['radiology_hours']}
- Visiting hours (admitted patients): {h['visiting_hours']}

## Fees and payment
- Consultation fee depends on the doctor (500 to 1,500 rupees). Always use the fee returned by the booking tools.
- New patients pay a one-time registration fee of {h['registration_fee']} rupees.
- {h['followup_rule']}.
- Payment: {h['payment_modes']}
- Insurance: {h['insurance']}.

## Other
- Parking: {h['parking']}.
- Staff languages: {h['languages_staff']}.

## Facilities
{fac}
""", encoding="utf-8")

    lines = [f"# {h['name']} — departments and doctors\n",
             "Use this to answer questions about which doctors and departments exist.",
             "NEVER use this file to say a slot is free. Live availability comes only from the check_availability tool.\n"]
    for d in DEPARTMENTS:
        lines.append(f"## {d[1]} ({d[2]}) — code {d[0]}")
        lines.append(f"Location: {d[3]}. Treats: {d[6]}. Services: {d[7]}. Sunday OPD: {'yes' if d[5] else 'no'}.\n")
        for doc in [x for x in DOCTORS if x["department_code"] == d[0]]:
            lines.append(f"- **{doc['full_name']}** ({doc['code']}), {doc['designation']}, {doc['qualification']}, "
                         f"{doc['experience_years']} years. Languages: {', '.join(doc['languages'])}. "
                         f"Special interest: {doc['special_interests']}. Fee: {doc['consultation_fee']} rupees. "
                         f"Usual OPD: {schedule_text(doc['code'])}. Room {doc['room']}.")
        lines.append("")
    (kb / "02_departments_and_doctors.md").write_text("\n".join(lines), encoding="utf-8")

    (kb / "03_faqs.md").write_text(f"# {h['name']} — frequently asked questions\n\n" +
                                   "\n\n".join(f"**Q: {qq}**\nA: {a}" for qq, a in FAQS) + "\n", encoding="utf-8")

    (kb / "04_booking_policy.md").write_text(f"# {h['name']} — appointment policy\n\n" +
                                             "\n".join(f"- **{k}:** {v}" for k, v in BOOKING_POLICY) + "\n", encoding="utf-8")

    sym = "\n".join(f"- **{s[0]}** (caller may say: {s[1]}) -> **{dept_name[s[2]]}** ({s[2]})." +
                    (f" Note: {s[4]}" if s[4] else "") for s in SYMPTOMS)
    (kb / "05_symptom_to_department_guide.md").write_text(f"""# Symptom to department guide (routing only)

Purpose: help the caller pick the right department. This is NOT a diagnosis.

Rules:
- Say "these problems are usually seen by our <department> doctors". Never name a disease, cause, test result or medicine.
- Never tell a caller to wait, stay home or "come only if it gets worse".
- Check the emergency red-flag list FIRST. If any red flag matches, follow the emergency script instead of booking.
- Children under 16 go to Paediatrics unless the problem is teeth, eyes or ENT.
- If the caller is unsure or has many vague symptoms, offer General Medicine.

{sym}
""", encoding="utf-8")

    rf = "\n".join(f"{i}. {r[0]} (caller may say: {r[1]})" for i, r in enumerate(RED_FLAGS, 1))
    (kb / "06_emergency_red_flags.md").write_text(f"""# Emergency red flags — do NOT book an appointment

If the caller describes any of these happening now, stop the booking and say (in the caller's language):
"This sounds urgent. Please come to Kifi Hospital Emergency right away, it is open 24 hours, or call 108 for an ambulance.
Our emergency number is {h['emergency_phone']}. I am connecting you to our emergency desk now."
Then use the transfer to the emergency desk. If the transfer fails, repeat the emergency number slowly and end politely.

For thoughts of self-harm: speak calmly, give the emergency number and the free Tele-MANAS helpline 14416, and transfer to a person.

{rf}
""", encoding="utf-8")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "data").mkdir(exist_ok=True)
    (OUT / "supabase" / "migrations").mkdir(parents=True, exist_ok=True)
    build_workbook(OUT / "data" / "kifi_hospital_master_data.xlsx")
    build_seed(OUT / "supabase" / "migrations" / "003_seed.sql")
    build_kb(OUT / "rasen" / "knowledge_base")
    print("doctors", len(DOCTORS), "schedule rows", len(SCHEDULES), "symptoms", len(SYMPTOMS))
