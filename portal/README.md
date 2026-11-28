# Kifi Hospital — Staff portal

The website hospital staff use to run the OPD: see and manage the appointments that **Asha** (the voice agent) and
reception create, book patients, handle walk-ins, read call transcripts, send reminder lists to Rasen, and see reports.
It uses the same Supabase project as the voice agent. Full design: [PORTAL_SPEC.md](PORTAL_SPEC.md).

**Built with:** Next.js 15 (App Router) · TypeScript · Tailwind CSS + shadcn/ui · Supabase (auth, database, realtime) ·
Recharts · exceljs. All dates and times are shown in India time (IST), whatever the computer's time zone.

---

## 1. Run it on your Mac

```bash
cd portal
npm install          # first time only
npm run dev
```
Open the address it prints (usually http://localhost:3000) and sign in.

## 2. One-time setup

### Keys — `portal/.env.local`
Copy `.env.local.example` to `.env.local` and fill in (Supabase → Project Settings → API Keys):

| Variable | Where it's used | Safe in the browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Everywhere | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everywhere (the `sb_publishable_…` key) | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only: Admin → Staff (create/remove logins) and Doctor → Apply to future slots | **No. Never share it** |
| `RASEN_API_KEY` | Server only: playing call recordings (Calls panel, appointment page). Rasen → Developers → API keys, permission `calls.read` only | **No. Never share it** |

Restart `npm run dev` after changing `.env.local`.

### Database — run in Supabase → SQL Editor (in order, once)
| File | Needed? | What it does |
|---|---|---|
| `../supabase/migrations/001–004` | Yes (already done) | Tables, booking rules, sample hospital, nightly jobs |
| `../supabase/migrations/005_portal.sql` | **Yes** | Live updates on Today + the Reports function |
| `../supabase/migrations/006_hardening.sql` | Recommended before a real hospital | Staff can only change appointment notes and slot blocks directly; everything else goes through the checked booking functions |

All three portal files are safe to run more than once.

### First admin user
1. Supabase → **Authentication → Users → Add user** (email + password, tick *Auto Confirm User*).
2. SQL Editor:
   ```sql
   insert into public.staff_profiles (user_id, full_name, email, role)
   select id, 'Your Name', email, 'admin' from auth.users where email = 'you@example.com'
   on conflict (user_id) do update set role = 'admin';
   ```
After that, add everyone else from **Admin → Staff** inside the portal.

### Password-reset emails
Supabase → **Authentication → URL Configuration** → add `http://localhost:3000/**` (and later your live address) to
**Redirect URLs**.

---

## 3. Put it online (Vercel)

The portal lives in the `portal/` folder of the project repository (one repo for the whole project).

1. Push the project to a **private** GitHub repository.
2. **vercel.com → Add New → Project → Import** that repository.
3. **Root Directory: `portal`** (click *Edit*). Framework: Next.js (detected). Leave build settings as they are.
4. **Environment Variables** (before the first deploy): the four from your `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RASEN_API_KEY`.
   Mark the last two as **Sensitive**. The build fails without the first two.
5. **Deploy.** You get an address like `https://kifi-portal.vercel.app`.
6. **Supabase → Authentication → URL Configuration:**
   - **Site URL:** your Vercel address
   - **Redirect URLs:** add `https://<your-vercel-address>/**`
7. Open the live address, sign in, and check: Today shows the green **Live** badge, Excel downloads work, a call
   recording plays. Create tester logins in **Admin → Staff**.

Notes:
- Vercel's free *Hobby* plan is for non-commercial use. For a hospital you are paid by, use the *Pro* plan.
- Every push to GitHub redeploys automatically; each branch gets a preview address.
- Own domain (e.g. `portal.kifihospital.in`): add it in Vercel → Project → Domains, then to Supabase's Redirect URLs.

---

## 4. Acceptance checklist (PORTAL_SPEC §11)

| Check | Result |
|---|---|
| Non-staff login sees only "No access"; reception can't open admin pages | Done: server guards on every page and action (`lib/staff.ts`, `app/(app)/admin/layout.tsx`); database RLS behind them |
| Asha's booking appears on Today within 2 seconds | Done: Supabase Realtime (`components/use-live-updates.ts`), toast + highlight; 1-minute refresh as a fallback |
| Mark arrived → not auto-no-showed; cancel → slot opens in Schedule | Done by the database (`mark_no_shows`, appointment triggers) |
| Book: past/too-soon slots hidden; success shows code; same slot twice → "slot was just booked" | Done (`getOpenSlots`, `staff_book_appointment` error codes) |
| Walk-in appears on Today as Walk-in | Done |
| Doctor leave blocks open slots; page warns about booked patients | Done (database trigger + warning before saving) |
| Reminders CSV: exact Rasen columns, opens in Excel | Done: header `phone,patient_name,doctor_name,department,appointment_day,appointment_time,booking_code,booking_code_spoken`, no BOM |
| Reports match a manual SQL count | Uses one database function (`report_summary`) over the same tables; spot-check with SQL after real use |
| All dates/times IST even if the laptop's time zone changes | Done: every display goes through `lib/time.ts` (Asia/Kolkata); no browser-local date formatting |
| Works on a 1024px tablet | Checked in the browser at 1024px and 375px (phone): no sideways page scroll |
| No secret key in any browser file | Checked: production build scanned, 0 matches |

---

## 5. Call recordings
Rasen never puts recordings in webhooks, so the portal fetches them on demand: **Play recording** → `/api/recordings/<id>`
checks the staff login (and that the user can see that call), then streams the audio from Rasen with `RASEN_API_KEY`.
No public link to the audio is ever created, and each play is noted in the server logs (who and which call).
- Format: OGG, stereo (caller left, Asha right). Plays in Chrome, Edge and Firefox; other browsers get a Download link.
- "No recording for this call yet": Rasen is still processing (a few minutes after the call) or the call wasn't recorded.
- Before a real hospital: Asha's greeting should say the call is recorded (DPDP Act), and agree with the hospital how
  long recordings are kept.

## 6. Where things are

```
app/(auth)/            sign in, forgot/reset password, no access
app/(app)/             the portal (needs a staff login)
  page.tsx             Today
  appointments/        list + appointment page
  book/ walk-in/ schedule/ patients/ calls/ reminders/ reports/
  admin/               doctors, departments, holidays, settings, staff (admins only)
app/actions/           server actions (every one checks the user's role first)
app/api/export/        Excel and Rasen CSV downloads
components/            UI pieces (board, slot picker, badges, charts, admin forms)
lib/                   Supabase clients, time (IST), phone, status rules, errors
```

## 7. Build status
| Phase | What | Status |
|---|---|---|
| 1 | Setup, sign-in, layout, roles | Done |
| 2 | Today board, appointment detail | Done |
| 3 | Live updates, reports SQL | Done |
| 4 | Book, walk-in, doctor schedule | Done |
| 5 | Appointments, patients, calls, reminders | Done |
| 6 | Reports | Done |
| 7 | Admin pages | Done |
| 8 | Polish, checks, deploy guide | Done |
