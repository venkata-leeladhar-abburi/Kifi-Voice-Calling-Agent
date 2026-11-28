# Kifi Hospital Staff Portal — build specification

> **For Claude Code:** this file is the complete spec. Read it fully before writing code. The database already exists
> (Supabase project with migrations `001`–`004` from `../supabase/migrations`). Do **not** change existing tables or
> functions; add new SQL only as `../supabase/migrations/005_portal.sql` (section 6). Build in the phases of section 12,
> and stop after each phase for review.

---

## 1. What the portal is for
A simple, fast web app for hospital staff to see and manage the appointments that the voice agent (Asha) and
reception create. It replaces looking at raw Supabase tables.

**Users**
| Role | Who | Can do |
|---|---|---|
| `reception` | Front desk, OPD coordinators | Today board, check-in, walk-ins, book/reschedule/cancel, patients, call logs, reminders, reports (read) |
| `admin` | Hospital admin, you | Everything reception can, plus doctors, schedules, leaves, departments, holidays, settings, staff users |

A logged-in user who is **not** in `staff_profiles` sees a "No access — ask your admin" screen and nothing else.

**Design goals:** usable by non-technical reception staff on a desktop or tablet; 2 clicks for the most common jobs
(mark arrived, book a walk-in, find a patient's appointment); live updates when the agent books.

---

## 2. Tech stack
| Concern | Choice |
|---|---|
| Framework | Next.js 15, App Router, TypeScript, Server Components + Server Actions |
| Styling | Tailwind CSS + shadcn/ui (Button, Card, Table, Dialog, Sheet, Tabs, Badge, Select, Calendar, Popover, Command, Toast/Sonner, Skeleton, DropdownMenu, Form) |
| Supabase | `@supabase/supabase-js` + `@supabase/ssr` (cookie-based auth for server components and middleware) |
| Tables | TanStack Table v8 |
| Forms | react-hook-form + zod |
| Charts | Recharts |
| Dates | date-fns + date-fns-tz (all display in `Asia/Kolkata`) |
| Excel/CSV export | `exceljs` for .xlsx, plain CSV builder for Rasen campaign upload |
| Icons | lucide-react |
| Hosting | Vercel (free tier is fine for the demo) |

**Env vars**
```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...   # sb_publishable_... (or the legacy anon key)
SUPABASE_SERVICE_ROLE_KEY=...   # sb_secret_... SERVER ONLY. Used only by the admin "create staff user" action. Never import in client code.
```

---

## 3. Existing database contract (do not modify)

### Tables (key columns)
- `hospital_settings` (single row id=1): name, address, landmark, reception_phone, emergency_phone, ambulance_phone, opd_hours, registration_fee, timezone, grace_minutes, booking_window_days, min_lead_minutes, max_active_per_phone, max_no_shows
- `departments`: code (PK, e.g. `ORT`), name, name_hi, location, slot_minutes, sunday_opd, description, services, is_active, sort_order
- `doctors`: id (uuid), code (`DOC001`…), full_name, gender (M/F/O), department_code, designation, qualification, experience_years, languages text[], consultation_fee, slot_minutes, special_interests, room, is_active
- `doctor_schedules`: id, doctor_id, weekday (0=Sun…6=Sat), start_time, end_time
- `doctor_leaves`: id, doctor_id, start_date, end_date, reason — inserting/deleting automatically blocks/reopens slots
- `hospital_holidays`: holiday_date (PK), name — same automatic blocking
- `slots`: id, doctor_id, slot_date, start_time, end_time, status (`open` | `booked` | `blocked`), blocked_reason (`leave` | `holiday` | `inactive` | `manual`)
- `patients`: id, phone (unique, `+91XXXXXXXXXX`), full_name, email, no_show_count, booking_paused
- `appointments`: id, booking_code (`KF48213`), patient_id, patient_name, patient_age, patient_gender, relation, phone, email, doctor_id, department_code, slot_id (null for walk-ins), appt_date, start_time, end_time, visit_type (`new`|`follow_up`), reason, status, source (`voice_agent`|`reception`|`walk_in`|`portal`), reminder_status (`pending`|`confirmed`|`declined`|`no_answer`|`not_needed`), rasen_call_id, notes, arrived_at, cancelled_at, cancel_reason, rescheduled_from, created_at, updated_at
- `appointment_events`: appointment_id, from_status, to_status, actor, created_at (written automatically by a trigger)
- `call_logs`: id, rasen_call_id, direction, agent_name, phone, started_at, ended_at, duration_seconds, status, outcome, summary, transcript, recording_url, appointment_id, raw
- `staff_profiles`: user_id (→ auth.users), full_name, email, role (`admin`|`reception`)
- `symptom_map`: symptom_en, phrases_hi, department_code, is_red_flag, guidance

**Appointment statuses:** `booked` → `confirmed` (reminder said yes) → `arrived` → `in_consultation` → `completed`;
or `no_show` (set automatically 15 min after start), `cancelled`, `rescheduled` (old row when moved).

### Views (respect RLS)
- `v_appointments`: every appointments column + doctor_name, doctor_code, room, consultation_fee, department_name, time_label ("10:30 AM"), date_label ("Monday, 16 November")
- `v_reminders_due`: tomorrow's `booked` + `pending` reminders: phone, patient_name, doctor_name, department, appointment_day, appointment_time, booking_code, booking_code_spoken

### RPC functions for staff (call with the logged-in user's client: `supabase.rpc(name, args)`)
All return `jsonb` with `ok` (boolean), `message` (string) and, on error, `error` (code).
| Function | Args | Notes |
|---|---|---|
| `staff_book_appointment` | p_slot_id uuid, p_phone, p_patient_name, p_patient_age?, p_patient_gender?, p_relation?='self', p_visit_type?='new', p_reason?, p_email? | Skips the per-phone limits. Success returns booking_code, booking_code_spoken, doctor_name, department, date, date_spoken, time, arrive_by, location, room, consultation_fee, registration_fee, total_payable_at_counter |
| `staff_reschedule` | p_appointment_id uuid, p_new_slot_id uuid | Creates a new appointment (new code), marks old as `rescheduled` |
| `staff_set_status` | p_appointment_id uuid, p_status text, p_reason? | Allowed: booked→confirmed/arrived/cancelled/no_show, confirmed→arrived/cancelled/no_show, arrived→in_consultation/completed/booked (undo), in_consultation→completed, no_show→arrived |
| `staff_add_walk_in` | p_doctor_code, p_phone, p_patient_name, p_patient_age?, p_patient_gender?, p_reason? | Creates an `arrived` appointment with no slot for today |
| `staff_clear_booking_pause` | p_patient_id uuid | Re-enables phone booking for a patient |

Error codes you must show as friendly messages: `invalid_phone`, `missing_name`, `slot_not_found`, `slot_taken`,
`too_soon`, `duplicate` (includes `existing_booking_code`), `booking_paused`, `too_many_bookings`, `bad_transition`, `forbidden`.

### Direct table access allowed by RLS
- Staff: `select` on everything; `update` on `slots` (manual block/unblock), `patients` (notes, pause), `appointments` (notes only — status changes go through `staff_set_status`).
- Admin: insert/update/delete on `hospital_settings`, `departments`, `doctors`, `doctor_schedules`, `doctor_leaves`, `hospital_holidays`, `symptom_map`, `staff_profiles`.

### Other helpers you may call as admin
- `generate_slots(p_days int)` is **service-role only**. For "Regenerate slots" use a server action with the service role client.

---

## 4. Auth and access
- `/login`: email + password (`supabase.auth.signInWithPassword`). No public sign-up page. "Forgot password" uses Supabase reset email.
- `middleware.ts`: refresh the session with `@supabase/ssr`; unauthenticated users → `/login`.
- After login, load `staff_profiles` for `auth.uid()`. If none → `/no-access`. Put `{ role, full_name }` in a React context for the client and a `getStaff()` server helper.
- Hide admin navigation for `reception`; also guard admin pages on the server (redirect to `/` if not admin). RLS is the real protection; UI checks are for clarity.
- Logout in the user menu.

---

## 5. Pages

Layout: left sidebar (collapsible on tablet) + top bar with hospital name, live clock (IST), global search (booking code / phone / patient name), user menu.

Sidebar: **Today**, **Appointments**, **Book**, **Walk-in**, **Doctor schedule**, **Patients**, **Calls**, **Reminders**, **Reports**; admin section: **Doctors**, **Departments**, **Holidays**, **Settings**, **Staff**.

### 5.1 Today (`/`) — the reception home screen
- **KPI tiles:** Today's appointments · Arrived · Waiting (booked/confirmed, time passed but within grace) · No-shows · Booked by AI today · Calls today.
- **Filters:** department, doctor, status, source. Default: all.
- **Board:** table grouped by doctor (collapsible), sorted by time. Columns: time, booking code, patient (name, age, relation), phone (masked `98765 ••210`, click to reveal), department, visit type, source badge (AI / Reception / Walk-in), status badge, reminder badge, actions.
- **Row actions:** `Arrived`, `In consultation`, `Completed`, `No-show`, `Cancel` (with reason dialog), `Reschedule` (opens slot picker), `View`. Show only the actions valid for the current status (section 3 table).
- **Live:** subscribe to Supabase Realtime on `appointments` (filter `appt_date=eq.<today>`); new AI bookings appear with a short highlight and a toast "New booking by Asha: <patient> with <doctor> at <time>".
- Empty state: "No appointments yet today."

### 5.2 Appointments (`/appointments`)
- Server-paginated table over `v_appointments`, 50 per page.
- Filters: date range (default today → +7 days), department, doctor, status (multi), source, booking code / phone / name search.
- Export current filter to **Excel** (.xlsx) with readable columns.
- Click a row → detail.

### 5.3 Appointment detail (`/appointments/[id]`)
- Header: booking code (large, copy button), status badge, source.
- Patient card (name, age, gender, relation, phone, email, visit type, reason) with link to patient.
- Appointment card (doctor, department, date, time, room, location, fee, registration fee if new).
- Status actions (same rules), reschedule, cancel, notes (editable textarea, saves to `appointments.notes`).
- **Timeline** from `appointment_events` (who changed what, when; actor `voice_agent` shown as "Asha (AI)").
- If `rasen_call_id` → linked call: summary, transcript, recording player.
- If `rescheduled_from` → link to old appointment; if this row is `rescheduled`, link to the new one (find by `rescheduled_from = this.id`).

### 5.4 Book (`/book`) — reception books for a caller at the desk or on the phone
Three-step form on one page:
1. **Who:** department (searchable select) → doctor (optional; "Any doctor"), doctor gender filter.
2. **When:** date picker (today … today + booking_window_days), part of day chips (Morning / Afternoon / Evening / Any). Show a grid of open slots: query `slots` where `status='open'` and date, joined with doctors; hide times less than `min_lead_minutes` from now. Grouped by doctor, one chip per time.
3. **Patient:** phone (10 digits, auto-search existing patient → show their upcoming appointments and pause status), patient name, age, gender, relation, visit type, reason, email (optional).
- Submit → `staff_book_appointment`. Success dialog with booking code (large), time, arrive-by, location, amount payable, and **Print slip** (simple printable card).
- Handle `slot_taken` by refreshing the grid with a message.

### 5.5 Walk-in (`/walk-in`)
- Quick form: doctor (searchable, shows who is in OPD now based on today's schedule), phone, name, age, gender, reason → `staff_add_walk_in`.
- Below: today's walk-in list (source `walk_in`) with status actions.

### 5.6 Doctor schedule (`/schedule`)
- Pick a date and a department (or a doctor). Show a day view: columns per doctor, rows per time; each cell = slot status: open (light), booked (patient name + status colour), blocked (striped, reason).
- Click an open slot → book (prefilled §5.4 step 3). Click a booked slot → appointment detail drawer.
- Click an open slot → "Block slot" (sets `status='blocked', blocked_reason='manual'`); blocked manual slot → "Unblock".
- Week view toggle: per doctor, 7 columns with counts (booked / total).

### 5.7 Patients (`/patients`)
- Search by phone or name. Table: phone, name, total appointments, upcoming, no-shows, paused badge.
- Patient page: details, all appointments (history), "Re-enable phone booking" button if `booking_paused` (→ `staff_clear_booking_pause`).

### 5.8 Calls (`/calls`)
- Table over `call_logs`: time, direction, phone (masked), duration (mm:ss), outcome badge (booked / rescheduled / cancelled / info / emergency / transferred / not_connected), linked booking code.
- Filters: date range, outcome. Emergency calls highlighted red.
- Row → drawer: summary, transcript (chat bubbles: caller vs Asha), recording player (`recording_url`), raw JSON collapsible (admin only).

### 5.9 Reminders (`/reminders`)
- Table of `v_reminders_due` (tomorrow).
- **Download CSV for Rasen** button: columns exactly `phone,patient_name,doctor_name,department,appointment_day,appointment_time,booking_code,booking_code_spoken` (UTF-8, header row). File name `kifi-reminders-YYYY-MM-DD.csv`.
- Second tab: tomorrow's appointments with their current `reminder_status` (pending / confirmed / declined / no_answer) and counts.
- Short instructions box: "Upload this file in Rasen → Campaigns → Kifi Hospital – Reminders, 4–7 PM."

### 5.10 Reports (`/reports`)
Date range picker (default last 30 days). Uses the RPC from section 6.
- Tiles: total bookings, % booked by AI, completed, no-show rate, cancellations, calls handled, average call length, emergencies detected.
- Charts: bookings per day (line, split AI vs reception vs walk-in); bookings by department (horizontal bar); no-show rate by department (bar); calls by outcome (bar); busiest hours (bar by hour).
- Export all tables to Excel.

### 5.11 Admin — Doctors (`/admin/doctors`, `/admin/doctors/[id]`)
- List with department, designation, fee, active toggle.
- Doctor page tabs: **Profile** (all fields; languages as tag input) · **Weekly schedule** (editable rows weekday / start / end; validate no overlaps; after saving, offer "Apply to future slots" → server action that deletes this doctor's future `open` slots and calls `generate_slots(14)` with the service role) · **Leaves** (add/delete; show affected booked appointments in that range with a warning and a link to reschedule them).
- Add doctor: generate next code `DOCnnn`.

### 5.12 Admin — Departments, Holidays, Settings, Staff
- Departments: edit names, location, slot minutes, Sunday OPD, active.
- Holidays: list/add/delete (warn about booked appointments on that date).
- Settings: edit `hospital_settings` (grace minutes, booking window, lead time, limits, phones, address).
- Staff: list `staff_profiles`; **Add staff** (email, name, role, temporary password) → server action using the service role: `auth.admin.createUser({ email, password, email_confirm: true })` then insert `staff_profiles`. Change role; remove (delete profile + auth user).

---

## 6. New SQL for the portal (`supabase/migrations/005_portal.sql`)
Create this file and run it in the Supabase SQL editor before Phase 3.

```sql
-- Live updates for the Today board
alter publication supabase_realtime add table public.appointments;

-- Reports in one call (respects RLS because it is security invoker)
create or replace function public.report_summary(p_from date, p_to date)
returns jsonb language sql stable security invoker set search_path = public as $$
  with a as (select * from appointments where appt_date between p_from and p_to),
       c as (select * from call_logs where (started_at at time zone 'Asia/Kolkata')::date between p_from and p_to)
  select jsonb_build_object(
    'total',        (select count(*) from a where status <> 'rescheduled'),
    'by_ai',        (select count(*) from a where source = 'voice_agent' and status <> 'rescheduled'),
    'completed',    (select count(*) from a where status = 'completed'),
    'no_shows',     (select count(*) from a where status = 'no_show'),
    'cancelled',    (select count(*) from a where status = 'cancelled'),
    'calls',        (select count(*) from c),
    'avg_call_sec', (select coalesce(round(avg(duration_seconds)), 0) from c),
    'emergencies',  (select count(*) from c where outcome = 'emergency'),
    'per_day',      (select coalesce(jsonb_agg(x order by x.day), '[]') from (
                       select appt_date as day,
                              count(*) filter (where source = 'voice_agent') as ai,
                              count(*) filter (where source = 'reception' or source = 'portal') as reception,
                              count(*) filter (where source = 'walk_in') as walk_in
                       from a where status <> 'rescheduled' group by appt_date) x),
    'by_department',(select coalesce(jsonb_agg(x order by x.total desc), '[]') from (
                       select d.name as department, count(*) as total,
                              count(*) filter (where a.status = 'no_show') as no_shows
                       from a join departments d on d.code = a.department_code
                       where a.status <> 'rescheduled' group by d.name) x),
    'by_hour',      (select coalesce(jsonb_agg(x order by x.hour), '[]') from (
                       select extract(hour from start_time)::int as hour, count(*) as total
                       from a where status <> 'rescheduled' group by 1) x),
    'calls_by_outcome', (select coalesce(jsonb_agg(x), '[]') from (
                       select coalesce(outcome, 'unknown') as outcome, count(*) as total from c group by 1) x)
  )
$$;
grant execute on function public.report_summary(date, date) to authenticated;
```

---

## 7. Data and time rules
- Store and compare in the database's terms; **display everything in IST** (`Asia/Kolkata`). "Today" = IST date, never the browser's.
- Times: show `h:mm AM/PM`. Dates: `Mon, 16 Nov`. Durations: `m:ss`.
- Phone input: accept any format; send as typed (the database normalises); display `+91 98765 43210`; mask on lists.
- Booking codes: always uppercase; search accepts with or without `KF`.
- Never show `slot_id`/uuid to users.

---

## 8. Visual design
Calm, clinical, trustworthy, high contrast, generous spacing. Light theme first (dark optional).
| Token | Value |
|---|---|
| Primary | Teal `#0F766E` (hover `#115E59`) |
| Accent | Sky `#0284C7` |
| Background | `#F8FAFC`, cards white, border `#E2E8F0` |
| Text | `#0F172A`, muted `#64748B` |
| Danger | `#DC2626` |
| Font | Inter (UI), tabular numbers for times and codes |
| Radius | 10px cards, 8px inputs |

**Status badge colours**
| Status | Colour |
|---|---|
| booked | blue |
| confirmed | teal |
| arrived | amber |
| in_consultation | violet |
| completed | green |
| no_show | red |
| cancelled | gray |
| rescheduled | slate (outline) |

**Source badges:** AI (sparkle icon, teal outline) · Reception · Walk-in.
Buttons ≥ 40px tall for tablet use. Every action gives a toast. Destructive actions confirm in a dialog.
Accessibility: WCAG AA contrast, keyboard navigable tables, focus rings, labels on all inputs.

---

## 9. Folder structure
```
portal/
  app/
    (auth)/login/page.tsx
    (auth)/no-access/page.tsx
    (app)/layout.tsx                  # sidebar + topbar, requires staff
    (app)/page.tsx                    # Today
    (app)/appointments/page.tsx
    (app)/appointments/[id]/page.tsx
    (app)/book/page.tsx
    (app)/walk-in/page.tsx
    (app)/schedule/page.tsx
    (app)/patients/page.tsx
    (app)/patients/[id]/page.tsx
    (app)/calls/page.tsx
    (app)/reminders/page.tsx
    (app)/reports/page.tsx
    (app)/admin/doctors/page.tsx
    (app)/admin/doctors/[id]/page.tsx
    (app)/admin/departments/page.tsx
    (app)/admin/holidays/page.tsx
    (app)/admin/settings/page.tsx
    (app)/admin/staff/page.tsx
    api/export/[kind]/route.ts        # xlsx / csv downloads
  components/                         # ui (shadcn), status-badge, slot-grid, appointment-table, kpi-tile, transcript-view …
  lib/
    supabase/server.ts  client.ts  admin.ts (service role, server only)  middleware.ts
    time.ts  phone.ts  format.ts  errors.ts (error code → friendly text)
    types.ts                          # generate with: npx supabase gen types typescript --project-id <ref> > lib/database.types.ts
  middleware.ts
  .env.local.example
```

---

## 10. Friendly error messages (`lib/errors.ts`)
| Code | Message |
|---|---|
| slot_taken | "This slot was just booked. Pick another time." |
| duplicate | "This patient already has an appointment with this doctor that day (code {existing_booking_code})." |
| booking_paused | "Phone booking is paused for this number after missed appointments. Clear the pause on the patient page if appropriate." |
| invalid_phone | "Enter a valid 10-digit mobile number." |
| too_soon | "That time is too close. Choose a later slot." |
| bad_transition | "This status change isn't allowed." |
| forbidden | "You don't have permission for this." |
| default | Show the `message` from the database |

---

## 11. Acceptance checklist
- [ ] Non-staff user sees only the no-access page; reception can't open admin pages.
- [ ] A booking made by the voice agent appears on Today within 2 seconds without refresh.
- [ ] Mark arrived → no-show job doesn't touch it; mark cancelled → the slot shows open in Schedule.
- [ ] Book from `/book`: slot grid hides past and too-soon slots; success shows the code; booking the same slot twice shows `slot_taken`.
- [ ] Walk-in appears on Today with source Walk-in.
- [ ] Adding a doctor leave turns that doctor's open slots blocked in Schedule; the page warns about booked ones.
- [ ] Reminders CSV downloads with the exact column names and opens correctly in Excel and in Rasen.
- [ ] Reports numbers match a manual SQL count for the same range.
- [ ] All dates/times are IST even if the laptop's time zone is changed.
- [ ] Works on a 1024px tablet screen.
- [ ] No service role key in any client bundle (search the build output).

---

## 12. Build phases (paste one prompt at a time into Claude Code)

**Phase 1 — Setup and auth**
> Read portal/PORTAL_SPEC.md fully. Create the Next.js 15 app in `portal/` with TypeScript, Tailwind and shadcn/ui as in section 2 and the folder structure in section 9. Set up @supabase/ssr clients, middleware, login, no-access, the app layout with sidebar and top bar, role context and server guards (section 4). Generate database types. Stop and show me how to run it.

**Phase 2 — Today board and appointment detail**
> Build sections 5.1 and 5.3 with status actions via `staff_set_status`, the status badges and colours from section 8, phone masking, and friendly errors from section 10.

**Phase 3 — Live updates and reports SQL**
> Create `supabase/migrations/005_portal.sql` from section 6 (I will run it). Add Realtime to the Today board (5.1) with the toast.

**Phase 4 — Booking, walk-in, schedule**
> Build 5.4, 5.5 and 5.6, including the slot grid, print slip and manual block/unblock.

**Phase 5 — Appointments list, patients, calls, reminders**
> Build 5.2, 5.7, 5.8, 5.9 with Excel and CSV export routes.

**Phase 6 — Reports**
> Build 5.10 using `report_summary` and Recharts.

**Phase 7 — Admin**
> Build 5.11 and 5.12, including the service-role server actions for staff creation and slot regeneration (server only).

**Phase 8 — Polish and checks**
> Go through the acceptance checklist in section 11, fix issues, add loading skeletons and empty states everywhere, and write a README with setup and Vercel deployment steps.
