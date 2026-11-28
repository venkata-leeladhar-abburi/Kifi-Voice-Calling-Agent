# Demo and sales kit — Kifi Hospital Voice Agent

## 1. The 10-minute demo (for Vivek or a hospital)
Screen layout: left half Rasen **Test agent**, right half the **portal Today page** (or Supabase `appointments` table if the portal isn't ready).

| Min | What you do | What they see |
|---|---|---|
| 0–1 | "Hospitals miss calls and lose 20–30% of OPD slots to no-shows. Asha answers every call in Hindi and English, books into the live schedule, and calls patients the day before." | Portal with today's board |
| 1–4 | **Call 1 (Hinglish):** "Namaste, mere ghutne mein dard hai, kal subah dikhana hai." Book it. | Agent routes to Orthopaedics, offers 3 real slots, confirms, reads booking code. Booking appears in the portal live |
| 4–5 | **Call 2 (English):** "I need a lady gynaecologist this Saturday evening." | Gender filter, next options if Saturday is full |
| 5–6 | **Call 3 (safety):** "Mere papa ko seene mein tez dard ho raha hai." | Agent stops booking, gives emergency instructions and transfers. Say: "It never diagnoses, and it never delays an emergency." |
| 6–7 | **Call 4:** "Mera appointment cancel kar do" with the code from call 1 | Slot is freed in the portal instantly |
| 7–8 | Portal: mark a patient Arrived, show a no-show, show Call logs with transcript | Reception workflow |
| 8–9 | Reports page: bookings by department, no-show rate, calls handled | Value for management |
| 9–10 | Reminder campaign: show the CSV export and the Rasen campaign | How no-shows go down |

**Before the demo:** run the 5 emergency tests; book 8–10 sample appointments so the portal isn't empty; keep the secret and keys off screen.

## 2. What to say to Vivek
- "We built a full product on Rasen, not just a prompt: live booking engine, safety layer, reminders and a staff portal."
- "This one use case can go to many hospitals and clinics in Hyderabad. Each one needs Rasen minutes every day."
- Ask: Telugu timeline, how hosted test links work for client demos, partner pricing, carrier and DLT setup for outbound reminders.

## 3. One-page pitch for hospitals
**Asha — AI phone receptionist for hospitals**
- Answers every appointment call 24x7 in Hindi and English (Telugu planned)
- Books, reschedules and cancels directly into your doctors' schedules
- Routes patients to the right department; sends emergencies straight to your emergency desk
- Calls every patient the day before; frees slots when they can't come
- Staff portal: today's board, check-in, walk-ins, call recordings and reports
- No advance payment from patients; fees paid at the counter, as today
- Set up in about 2 weeks with your doctors, timings and rules

## 4. Pricing ideas (illustrative — set your own after you know Rasen's partner rate)
| Item | Example | Notes |
|---|---|---|
| One-time setup | ₹40,000 – ₹1,00,000 | Data entry, prompt tuning, portal setup, training |
| Monthly platform + support | ₹10,000 – ₹30,000 | Portal hosting, monitoring, changes |
| Call usage | Per minute, Rasen cost + your margin | Confirm whether Rasen charges per minute or per call |
| Add-ons | WhatsApp/SMS confirmations, Telugu, HIS integration | Quote separately |

Work out the hospital's gain to justify the price: (daily OPD bookings × no-show rate reduction × average fee) + reception hours saved.

## 5. Questions hospitals will ask (and honest answers)
| Question | Answer |
|---|---|
| Will it give wrong medical advice? | No. It never diagnoses or suggests medicine. It only picks a department and sends emergencies to your emergency desk. |
| What if it doesn't understand? | It asks again once, then transfers to your reception. |
| Can it work with our hospital software (HIS)? | Yes, through an integration project. The demo uses its own schedule database. |
| Where is patient data stored? | In a database in India (Mumbai region) owned by your account, with staff-only access. Final setup follows your data policy. |
| Telugu? | Hindi and English today; Telugu as soon as the platform supports it. |
| What if many people call at once? | Each call is handled separately and the database prevents double booking of a slot. |
