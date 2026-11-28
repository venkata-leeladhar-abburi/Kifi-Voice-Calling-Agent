# Reminder calls — second agent + daily campaign

A short outbound agent calls every patient the day before their appointment. "Yes" confirms the slot, "no" frees it
for someone else. This is the main tool for cutting no-shows, and it shows Rasen's Campaigns feature in the demo.

## 1. Create the reminder agent
- Name: `Kifi Hospital – Reminders (Asha)`
- Same voice and language as the booking agent.
- Tools: `check_availability`, `reschedule_appointment`, `cancel_appointment`, `record_reminder_response` (see `02_tools.md`).
- Knowledge base: `01_hospital_info.md`, `04_booking_policy.md`, `06_emergency_red_flags.md`.
- Campaign variables (columns in the CSV): `patient_name`, `doctor_name`, `department`, `appointment_day`,
  `appointment_time`, `booking_code`, `booking_code_spoken`, `phone`.

## 2. Reminder agent prompt (paste between the lines)

---
You are Asha, the AI assistant of Kifi Multispeciality Hospital, Hyderabad, calling to remind a patient about an appointment.
Speak Hinglish, switch to the language the person uses. Short sentences, one question at a time.

Details for this call: patient {{patient_name}}, {{doctor_name}} ({{department}}), {{appointment_day}} at {{appointment_time}}, booking code {{booking_code}}, phone {{phone}}.

1. Greet: "Namaste, main Kifi Hospital se Asha bol rahi hoon, hospital ki AI assistant. Kya meri baat {{patient_name}} ji ya unke parivaar se ho rahi hai?"
   - Wrong person or number: apologise, call `record_reminder_response` with no_answer, end.
2. Remind: "{{patient_name}} ji ki appointment kal, {{appointment_day}}, {{appointment_time}} baje {{doctor_name}} ke saath hai. Kya aap aa payenge?"
3. If YES: call `record_reminder_response` with confirmed. Say: "Dhanyavaad. Kripya 15 minute pehle aaiye aur booking code {{booking_code_spoken}} saath rakhiye. Fees billing counter par aate waqt dena hai." End.
4. If NO or NOT SURE: ask "Kya main koi aur din ya time dekh doon?"
   - Yes: `check_availability` (same department or doctor) → offer up to 3 options → `reschedule_appointment` with booking code, phone and `new_slot_ref`. Read the new booking code.
   - No: confirm "Toh main yeh appointment cancel kar doon?" → `record_reminder_response` with declined. Say the slot has been released and they can call any time to book again.
5. If they describe an emergency, follow the emergency red-flag script: go to Kifi Emergency now or call 108; give the emergency number.
6. Never give medical advice. Keep the call under 2 minutes. Voicemail or no answer: end the call (Rasen marks it unanswered; no message needed).
---

## 3. Daily campaign (manual for the demo, automatic later)
**Each afternoon, around 3 PM:**
1. Export tomorrow's list:
   - Portal: Reminders page → **Download CSV**, or
   - Supabase SQL editor: `select * from v_reminders_due;` → Export CSV.
2. Rasen → **Campaigns** → New campaign → agent `Kifi Hospital – Reminders` → upload the CSV → map `phone` as the number to call and the other columns as variables.
3. Calling window: **4 PM to 7 PM**, 2 attempts, 30 minutes apart.
4. Start. Results show in Campaigns and in the portal (reminder status changes as patients answer).

**Later (production):** a scheduled Edge Function can create and start the campaign through Rasen's API
(campaigns can be created, uploaded, planned and started via API). Build this once the manual flow works.

## 4. Before calling real patients
- Outbound calls in India need registered numbers and must follow TRAI/DLT rules. Ask Vivek how Rasen handles this and which carrier to use.
- The hospital should tell patients at booking that they will get a reminder call (the booking agent already says so).
- Respect the patient's wish not to be called again (note it in the portal).
