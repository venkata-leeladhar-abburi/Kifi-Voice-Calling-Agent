# Kifi Hospital voice agent: project knowledge

Everything we learned while building **Asha**, an AI phone receptionist for the fictional Kifi Multispeciality
Hospital (Madhapur, Hyderabad), on the **Rasen** voice platform with a **Supabase** backend and a **Next.js staff
portal**. Use this to write guides, brief new people, and prepare conversations with Rasen.

Built mostly between 15 and 28 November 2026. All hospital data, people and phone numbers in the repo are fictional.

---

## 1. Status at a glance

| Part | Status | Notes |
|---|---|---|
| Booking engine (Supabase SQL) | ✅ Working | Real slots, booking codes, no double booking, no-show job, reminders view |
| Agent tools (Edge Function `agent-tools`) | ✅ Working | 8 tools, 0.4–1.2 s per call in production |
| Asha in Rasen (browser test) | ✅ Very good | Hinglish/English, books, changes, cancels, answers FAQs, emergency script |
| Asha on a real phone (Vobiz trial) | ⚠️ Partly | Calls connect and book; **audio breaks for callers**; **transfers drop the call** (see §5, items 20–21) |
| Call webhook (`rasen-webhook`) | ✅ Working | Stores calls, transcripts, outcome; links bookings even without a transcript |
| Staff portal (`portal/`) | ✅ Built (8 phases) | Runs locally; ready for Vercel |
| Call recordings in portal | ✅ Working | Streamed from Rasen through the portal; ~0.5 s to start |
| Incoming calls on a phone number | ❌ Not yet | Vobiz trial numbers can't receive calls; needs a paid number |

---

## 2. How it fits together

```
Caller's phone
   │  (PSTN)
Vobiz  ── carrier, Indian number (+91 80 6426 4631, trial: outbound only)
   │  (media stream)
Rasen  ── Asha: speech-to-text → LLM (prompt + knowledge base + tools) → text-to-speech
   │        │ during the call: webhook tools (x-kifi-key header)
   │        ▼
   │   Supabase Edge Function  agent-tools/<tool>  ──►  Postgres functions (booking engine)
   │
   │  after the call: webhooks call.completed / call.analyzed / call.failed / tool.failed
   ▼
Supabase Edge Function  rasen-webhook  ──►  call_logs (+ links the booking)

Staff portal (Next.js, Vercel)  ◄──►  Supabase (login, RLS, Realtime live board)
        └── /api/recordings/<id>  ──►  Rasen API (recording download, server-side key)
```

**Why this split:** Rasen does the conversation; Supabase owns every rule that must never be wrong (slot availability,
double booking, limits per phone, no-shows). The AI can't book a slot that isn't free, because the database refuses.

---

## 3. What we built (where to find it)

| Area | Files | What it does |
|---|---|---|
| Database | `supabase/migrations/001–004` | Tables, booking engine, seed (20 departments, 58 doctors), nightly slot generation, no-show job |
| Portal SQL | `005_portal.sql` (required), `006_hardening.sql` (recommended) | Realtime + reports function; column-level write limits for staff |
| Agent tools | `supabase/functions/agent-tools` | 8 tools: date/time, departments, doctors, availability, book, find, reschedule, cancel |
| Call webhook | `supabase/functions/rasen-webhook` | Standard Webhooks signature check; merges out-of-order events; links bookings |
| Rasen setup | `rasen/05_rasen_prompt_sections.md`, `rasen/07_rasen_tools_json.md`, `rasen/RASEN_SETUP_GUIDE.md` | Paste-ready prompt sections and tool JSON in the format Rasen's editor accepts |
| Knowledge base | `rasen/knowledge_base/*.md` | Hospital info, doctors, FAQs, policy, symptom→department, red flags |
| Staff portal | `portal/` | Today board (live), appointments, book, walk-in, doctor schedule, patients, calls + recordings, reminders CSV, reports, admin |
| Test tools | `scripts/call_me.py`, `testing/QUICK_TEST_SCRIPT.md` | Make Asha call your phone; 5-call test script |

Portal phases: 1 sign-in & layout · 2 Today board & appointment page · 3 live updates · 4 book / walk-in / schedule ·
5 lists & exports · 6 reports · 7 admin · 8 polish & checks. Details in `portal/README.md`.

---

## 4. Timeline (short)

1. **Rasen agent setup (Step 5):** rewrote Rasen's 4 generated prompt sections (it said "cannot book" and had no
   emergency rule), removed unsupported variables, added data-extraction fields.
2. **"Asha can't book":** tools were never added in Rasen. Backend proven working with curl, then 8 tools added
   through Rasen's JSON editor after four rounds of format errors.
3. **Staff portal:** built in 8 phases with live updates and reports.
4. **Webhook:** connected; rewritten after reading Rasen's real event format.
5. **Recordings:** added a staff-only proxy; fixed a 1–2 minute hang.
6. **Interruptions:** measured 1-in-3 cut-ins; changed turn-taking to 800 ms and added prompt rules.
7. **Real phone:** chose Vobiz; trial number can only call out, so Asha calls the tester (`call_me.py`).
8. **Found** that phone calls ran an old published version; published. Transfers and audio quality are the open items.

---

## 5. Problems, causes and fixes

| # | Problem | Real cause | Fix | Status |
|---|---|---|---|---|
| 1 | Rasen's generated prompt said Asha "cannot book", no emergency handling | Generic template | Rewrote all 4 sections (`rasen/05_…`) | ✅ |
| 2 | `{{variables}}` stayed empty | Rasen fills only `agent_name` and `language` | Removed variables; Asha calls `get_date_time` for "today/kal" | ✅ |
| 3 | Asha couldn't check or book | Tools were never added in Rasen | Added 8 webhook tools | ✅ |
| 4 | `curl` test returned unauthorized | Wrong/placeholder secret | Used the real `AGENT_TOOL_SECRET` | ✅ |
| 5 | Tool JSON rejected 4 times | Rasen's **dashboard** editor format differs from its **API** docs (no `source`, no `schema.description`, needs `value_type`, needs parameter `description`) | Final format in `rasen/07_…` | ✅ |
| 6 | Webhook signatures would never verify | We first assumed a hex HMAC in custom headers | Standard Webhooks (`webhook-id/-timestamp/-signature`, base64, whsec_ key) | ✅ |
| 7 | Webhook could lose transcripts | Rasen sends `call.completed` and `call.analyzed` separately, in any order, possibly twice | Merge per call; never blank a filled field | ✅ |
| 8 | Calls had no phone number / recording link | Rasen webhooks never include phone numbers or recording URLs (privacy by design) | Phone from the booking, from call metadata (outbound) or an optional `caller_phone` field; recordings via API | ✅ |
| 9 | Admin login showed "No access" | `staff_profiles` insert matched 0 rows | `insert … on conflict` with `lower(email)`; portal now shows the DB error | ✅ |
| 10 | Reports page: function missing | Part of `005_portal.sql` didn't apply / API cache | Re-run; added `notify pgrst, 'reload schema'` | ✅ |
| 11 | Recordings took 1–2 minutes, then never played | Next.js keeps a copy of every `fetch`; cancelling the body stalls | Read the 1-byte probe body instead of cancelling; 15 s / 20 s timeouts | ✅ |
| 12 | Asha talked over callers | Turn-taking wait was 400 ms; callers pause 0.5–1 s. Measured **52 of 159 replies (1 in 3)** were cut-ins | 800 ms (`user_turn_timeout_ms`) avoids ~85%; prompt: half-sentence → "जी, बोलिए…", no "couldn't hear" for half sentences, greeting → short reply | ✅ |
| 13 | Phone call behaved worse than browser tests; no transcript | **Browser Test agent runs the draft; phone calls run the published version.** Phone call used a version published before the fixes | Publish; verified "0 differences" via the draft-diff API | ✅ |
| 14 | Outbound call booked but portal showed "Information", no booking | No transcript → no extraction → no booking code | Webhook links bookings Asha made **during the call** (time window, one phone only) | ✅ |
| 15 | Two bookings in one call | `book_appointment` ran twice (cut-ins + second confirmation on the old version) | Fixed by publish + turn-taking; check DB and cancel duplicates | ⚠️ watch |
| 16 | Vobiz trial number can't receive calls | Vobiz: trial accounts are outbound-only | Test by having Asha call you (`scripts/call_me.py`) | ✅ workaround |
| 17 | Emergency transfer dropped (first test) | Both transfer destinations were the **same phone Asha was calling** | Use a different phone for each destination | ✅ |
| 18 | Emergency transfer dropped (to another phone) | `transfer_handoff: indeterminate / call_ended` after 10 s. Most likely the trial account allows **1 call at a time** (a transfer needs 2) | Ask Vobiz; top up to leave trial | ⏳ open |
| 19 | Callers hear broken/choppy audio; recordings clear | Damage happens after Rasen, on the phone path (Vobiz trial route or Vobiz↔Rasen link). All 3 destination phones affected | Support tickets to Vobiz and Rasen with call IDs | ⏳ open |
| 21 | Deployed portal slow to open pages | Vercel ran the server code in the USA (default `iad1`); Supabase is in Mumbai (`ap-south-1`): 4–6 round trips of ~0.25 s per page. Login check also called Supabase Auth on every page | `portal/vercel.json` → `regions: ["bom1"]` (Mumbai); login verified locally with `getClaims()` (ES256 keys); layout queries in parallel | ✅ |
| 20 | Picking a carrier | Twilio: no Indian numbers. Plivo: needs GST/COI/Udyam. Exotel: trial PIN + KYC/enablement for streaming. Tata Smartflo: no trial, 3-month minimum | Vobiz: individual KYC (Aadhaar + PAN), cheapest | ✅ |

---

## 6. Mistakes we made (and the lesson)

| Mistake | Cost | Lesson |
|---|---|---|
| Guessed Rasen's tool JSON from the **API** docs | 4 rounds of errors; user frustration | When a UI has "Edit as JSON", build one item in the form, export it, then copy that shape |
| Flip-flopped on Response patience (800 → 400 → 800) | Extra test calls | Measure from transcripts (`start_ms/end_ms`) before changing timing settings |
| Assumed a webhook signature format | Would have rejected all real events | Read the provider's signing spec; test with a generated signature |
| Didn't say "Publish before phone tests" | A whole phone test ran the old Asha | Browser test = draft, phone = published. Publish, then verify with the draft-diff API |
| Set both transfer numbers to the test phone | Wasted an emergency test | Transfer destinations must be other phones than the one on the call |
| Didn't check Vobiz trial limits before setup | User expected incoming calls | Check trial limits (inbound, concurrency, routes) before choosing a test path |
| Ran a production build while the dev server used the same folder | Briefly risked the running server | Build checks into a separate folder (`NEXT_DIST_DIR=.next-check`) |
| `shadcn add` overwrote customised button/input sizes | Re-applied tablet sizes | Back up customised UI files before adding components |

What we kept despite the mistakes: no wrong bookings, no leaked keys (every key stayed out of chat and out of the
repo), and every fix was verified against the live system.

---

## 7. How Rasen compares (from our build; verify before quoting to a client)

| Topic | Rasen (what we saw) | Typical alternatives |
|---|---|---|
| Privacy | Webhooks never carry phone numbers or recording URLs; recordings only via authenticated API | Many platforms send caller number and a recording link in the end-of-call webhook |
| India telephony | Native connectors for Exotel, Plivo, Smartflo, Vobiz, Twilio, SIP; +91 numbers routed to an India region | Often Twilio-first; India numbers need extra work |
| Testing | Browser Test agent (draft) and share links (published); **no "call my phone" button** found | Many offer a dashboard "test call to my phone" |
| Tools | Webhook tools with retry/side-effect settings, tool outcomes API with timings | Similar |
| Turn-taking | One "Response patience" setting; no documented barge-in/endpointing controls | Some expose endpointing / interruption sensitivity |
| Docs | Strong API reference + docs MCP server; **dashboard flows not documented** | Varies |
| Diagnostics | Tool outcomes, transcript timings; **no per-call audio quality data** | Some show MOS/jitter per call |

---

## 8. Open items and next steps

1. **Vobiz:** confirm the trial's concurrency limit and route quality; top up to leave the trial if needed. Retest
   transfers and audio on one known phone.
2. **Rasen:** send the feedback in `docs/RASEN_FEEDBACK.md` (transfer drop, missing transcript, audio).
3. **Incoming calls:** buy a regular Vobiz number after the trial; assign Asha as the inbound agent.
4. **Deploy the portal to Vercel** (`portal/README.md` §3) and give testers logins from Admin → Staff.
5. Run `testing/QUICK_TEST_SCRIPT.md` on the real number; ask Claude to "check my test calls".
6. Before a real hospital: run `006_hardening.sql`, real emergency/reception numbers, recording notice in the greeting
   (DPDP Act), agree recording retention, hospital-owned number (GST/company KYC), TRAI rules for reminder calls.

---

## 9. Useful identifiers (no secrets)

| What | Value |
|---|---|
| Supabase project ref | `hblmegbvmacipqztcpnq` |
| Agent tools URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/<tool>` |
| Webhook URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/rasen-webhook` |
| Rasen agent | `agent_01m8f2wt1w16e1wx0h8a7qs59s` (Kifi Hospital – Appointments (Asha)) |
| Vobiz trial number | `+91 80 6426 4631` (outbound only) |
| Calls for support tickets | old version, no transcript: `call_01m8h3pa59epft6f79tz2e5wva` · transfer drop: `call_01m8h5yw5nyvh1ykdmjkzqr403` · choppy audio: `call_01m8h4vmz3d78k8yb6ee3apnq0`, `call_01m8h54mkhaex60ppme3gkqhjh`, `call_01m8h59jnh72v3sa6hjqf90w2h` |

Secrets (`AGENT_TOOL_SECRET`, `RASEN_WEBHOOK_SECRET`, Supabase secret key, Rasen API keys, Vobiz auth token) live only
in Supabase secrets, `portal/.env.local` and Vercel. Never in chat, screenshots or Git.
