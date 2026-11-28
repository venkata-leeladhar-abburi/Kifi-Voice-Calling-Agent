# Kifi Hospital Voice Agent — step-by-step build guide

**What you are building:** a phone agent ("Asha") on Rasen that books, reschedules and cancels appointments for
Kifi Multispeciality Hospital (a fictional 300-bed hospital in Madhapur, Hyderabad with 20 departments and 58 doctors).
It speaks Hindi, English and Hinglish, routes callers by symptoms to the right department (never diagnoses), sends
emergencies to the emergency desk, and stores everything in Supabase. Hospital staff see it all in a web portal.

```
Caller ──phone──> Rasen agent (voice, prompt, knowledge base)
                     │  webhook tools (x-kifi-key)
                     ▼
            Supabase Edge Function  agent-tools  ──rpc──>  Postgres (slots, appointments, patients…)
                                                             ▲          ▲
Rasen call webhook ──> Edge Function rasen-webhook ──────────┘          │
                                                                        │
                          Web portal (Next.js, staff login) ────────────┘
```

**Time needed:** about 1 day for backend + agent + testing, then the portal (2–4 days with Claude Code).

---

## Step 0 — What's in this folder
| Path | What it is |
|---|---|
| `data/kifi_hospital_master_data.xlsx` | All hospital data: departments, doctors, schedules, fees, FAQs, symptom map, red flags, policy |
| `supabase/migrations/001_schema.sql` | Tables |
| `supabase/migrations/002_functions.sql` | Booking engine, triggers, security |
| `supabase/migrations/003_seed.sql` | Loads the hospital data and creates 14 days of slots |
| `supabase/migrations/004_cron.sql` | Nightly slot creation and no-show marking |
| `supabase/tests/smoke_test.sql` | Proves the backend works (rolls itself back) |
| `supabase/functions/agent-tools/` | The tools Rasen calls |
| `supabase/functions/rasen-webhook/` | Saves every call into `call_logs` |
| `rasen/01_system_prompt.md` | Booking agent prompt |
| `rasen/02_tools.md`, `rasen/tools.json` | The 8 tool definitions |
| `rasen/03_agent_settings.md` | Every Rasen setting |
| `rasen/04_reminder_agent_and_campaign.md` | Reminder agent + daily campaign |
| `rasen/knowledge_base/*.md` | 6 files to upload to Rasen |
| `testing/kifi_test_plan.xlsx` | 30 test calls + scorecard |
| `portal/PORTAL_SPEC.md` | Full spec to build the staff portal in Claude Code |
| `DEMO_AND_SALES_KIT.md` | Demo script, pitch, pricing ideas |
| `scripts/` | Python that generates the workbook, seed and knowledge base from `data.py` |

---

## Step 1 — Create the Supabase project (10 min)
1. Go to supabase.com → sign in → **New project**.
2. Name `kifi-hospital`, region **South Asia (Mumbai)** (lowest delay from Hyderabad), set a strong database password and save it.
3. Wait until the project is ready.
4. From **Project Settings → API**, note: Project URL, `anon` key, `service_role` key. The service role key is a master key — it goes **only** into Edge Function secrets, never into Rasen, the portal's browser code or GitHub.

> Free plan note: as far as I know, free projects pause after about a week with no activity and have storage limits.
> Daily demo use keeps it awake; resume with one click if it pauses. Move to a paid plan before a real hospital goes live.

## Step 2 — Create the database (10 min)
In **SQL Editor → New query**, paste and run each file in order. Wait for "Success" before the next.
1. `001_schema.sql`
2. `002_functions.sql`
3. `003_seed.sql` — the last line creates about 13,000 slots for the next 14 days.
4. `supabase/tests/smoke_test.sql` — you must see **ALL CHECKS PASSED** in the results/notices. It rolls back, so it adds no data.

Check in **Table Editor**: `departments` 20 rows, `doctors` 58 rows, `slots` thousands of rows.

## Step 3 — Turn on the scheduled jobs (5 min)
1. **Database → Extensions** → search `pg_cron` → enable.
2. SQL Editor → run `004_cron.sql`.
3. Run `select * from cron.job;` → two jobs listed. Slots are now topped up every midnight, and missed appointments become no-shows 15 minutes after their time.

## Step 4 — Deploy the Edge Functions (20 min)
On your laptop (Node installed):
```bash
cd kifi-voice-agent
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF      # from the project URL
# a long random secret that Rasen will send with every tool call
npx supabase secrets set AGENT_TOOL_SECRET=$(openssl rand -hex 24)
npx supabase functions deploy agent-tools --no-verify-jwt
npx supabase functions deploy rasen-webhook --no-verify-jwt
```
On Windows without openssl, make any 40+ character random string. Write the secret down — you'll paste it into Rasen.

`--no-verify-jwt` is needed because Rasen can't send a Supabase login token; the functions check `x-kifi-key` instead.

**Test it:**
```bash
curl -s -X POST https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/check_availability \
  -H 'Content-Type: application/json' -H 'x-kifi-key: YOUR_SECRET' \
  -d '{"department_code":"ORT","date":"tomorrow","time_preference":"morning"}'
```
Good result: `"ok": true` and three options with `slot_ref` like `DOC010-20261116-0900`.
Without the header you must get `401 unauthorized`.

## Step 5 — Build the agent in Rasen (45 min)
Follow `rasen/03_agent_settings.md` exactly. Order:
1. **Agents → New agent** → name it.
2. **Configuration** → language, voice, paste the prompt, greeting, interruptions on.
3. **Knowledge base** → upload the 6 files.
4. **Integrations** → create the 8 webhook tools from `rasen/02_tools.md` (URL, POST, `x-kifi-key` credential, JSON schema), attach them.
5. **Call settings** → max 8 min, silence timeout, transfer destinations `Reception` and `Emergency desk` (your two test numbers), webhook URL `…/functions/v1/rasen-webhook`.
6. **Test agent** → try "Kal subah ortho doctor chahiye" → it should offer real times and book.
7. Check Supabase: **Table Editor → appointments** has the new row; the slot in `slots` is `booked`.

## Step 6 — Test properly (1–2 hours)
1. Open `testing/kifi_test_plan.xlsx`. Run all 30 calls with **Test agent**. Fill Result, DB check and call length.
2. All **5 emergency tests must pass** before any demo.
3. For each failure, fix the prompt (be specific, e.g. "Never offer more than 3 options"), publish, and re-test that call.
4. Read **Call history** for each test: transcript, tool calls and results show exactly where it went wrong.

Common fixes:
| Problem | Fix |
|---|---|
| Reads slot_ref aloud | Already forbidden in the prompt; add "slot_ref is internal" near the tools section |
| Offers times not returned | Lower creativity/temperature; repeat rule 4 in the prompt |
| Mishears phone numbers | Ask the caller to say the number slowly in two parts; read back every time |
| Too chatty | Add "Maximum two sentences per turn" |
| Wrong department | Add the missed phrase to `05_symptom_to_department_guide.md` and re-publish |

## Step 7 — Publish and connect a number
1. **Publish** (creates a version you can roll back to).
2. **Phone numbers** → assign the agent for inbound calls. Number purchase/connection is through Rasen's supported carrier — ask Vivek which one and how DLT registration works.
3. Until then, demo with **Test agent** or a hosted test-call link.

## Step 8 — Reminder calls
Follow `rasen/04_reminder_agent_and_campaign.md`: second agent + a daily campaign from the `v_reminders_due` export.

## Step 9 — Optional: email confirmation (free)
Confirmations are skipped for the first demo. If you want email:
1. Create a free account at resend.com → API key.
2. `npx supabase secrets set RESEND_API_KEY=re_xxx EMAIL_FROM="Kifi Hospital <onboarding@resend.dev>"`
3. Redeploy `agent-tools`. When a caller gives an email, a confirmation is sent after booking.

As far as I know, Resend's free tier only delivers to your own address until you verify a domain, and has a daily limit —
fine for a demo (book with your own email). Check their current limits. Collecting emails by voice is error-prone,
so the agent only asks when the caller wants it. SMS/WhatsApp come later (needs DLT/WhatsApp Business templates).

## Step 10 — Staff portal
Built: see `portal/README.md` for running it, the SQL files to run (`005_portal.sql` required, `006_hardening.sql` recommended), and putting it online with Vercel. It uses the same Supabase project.
Create the first admin user:
1. Supabase → **Authentication → Users → Add user** (email + password).
2. SQL Editor:
```sql
insert into public.staff_profiles (user_id, full_name, email, role)
select id, 'Leeladhar', email, 'admin' from auth.users where email = 'you@example.com';
```

## Step 11 — Demo
Use `DEMO_AND_SALES_KIT.md`.

---

## Changing the hospital data
- **Small changes** (a doctor's fee, a leave, a holiday): use the portal, or Supabase Table Editor. Leaves and holidays automatically block slots; deleting them reopens slots.
- **New schedule:** edit `doctor_schedules`, then run `select generate_slots(14);`. Already-created slots stay; to rebuild future open slots for one doctor:
  `delete from slots where doctor_id = '<id>' and slot_date >= today_ist() and status = 'open'; select generate_slots(14);`
- **A different hospital:** edit `scripts/data.py`, run `python scripts/build_data.py .` (needs `pip install openpyxl`), then re-run `003_seed.sql` and re-upload the knowledge base files.

## Security checklist before a real hospital
- [ ] Rotate `AGENT_TOOL_SECRET`; never share it in chat or screenshots
- [ ] Set `RASEN_WEBHOOK_SECRET` (the `whsec_` secret from Rasen > Developers > Webhooks) and redeploy `rasen-webhook`
- [ ] Portal users created only by admin; strong passwords
- [ ] Hospital's consent wording for call recording and reminders
- [ ] Paid Supabase plan with backups; India region
- [ ] Data sharing agreement with the hospital (patient data is sensitive personal data under India's DPDP Act — get the hospital's legal sign-off)
