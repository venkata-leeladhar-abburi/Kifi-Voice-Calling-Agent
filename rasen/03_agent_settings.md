# Rasen agent settings — Kifi Hospital Appointment Agent

Rasen's public docs describe the features (agents, voices, variables, tools, knowledge, versions, phone routing,
campaigns, webhooks) but not every field name in the dashboard. Use the values below; if a field is named differently
or missing, pick the closest option and note it for your call with Vivek.

## 1. Create the agent (Agents page)
| Field | Value |
|---|---|
| Agent name | `Kifi Hospital – Appointments (Asha)` |
| Workspace | workwithonestop |
| Purpose / description | Inbound appointment booking, rescheduling and cancellation for Kifi Multispeciality Hospital |

## 2. Configuration tab
| Setting | Value | Why |
|---|---|---|
| Language | Hindi + English / Hinglish (pick "Hinglish" if offered, else Hindi with English allowed) | Callers mix both |
| Voice | Calm, clear female voice that sounds natural in Hindi. Listen to 3–4 and pick the one that says numbers and English doctor names best | The agent's name is Asha |
| Speaking speed | Normal to slightly slow (about 0.9–1.0x) | Phone audio and older callers |
| Prompt / instructions | Paste `01_system_prompt.md` (the part between the lines) | |
| First message / greeting | "Namaste, Kifi Hospital mein aapka swagat hai. Main Asha hoon, hospital ki AI assistant. Main aapki appointment book karne, badalne ya cancel karne mein madad kar sakti hoon. Bataiye, aaj main aapki kya madad karoon?" | Discloses AI at the start |
| Who speaks first | Agent | |
| Interruptions (barge-in) | On | Callers interrupt often |
| Creativity / temperature (if shown) | Low (0.2–0.4) | Fewer made-up answers |

### Variables
Create these if Rasen supports variables; map them to the system values Rasen offers (ask Vivek which built-in ones exist).
| Variable | Value | Fallback if not available |
|---|---|---|
| `current_date` | Today's date and weekday (system) | Agent calls `get_date_time` |
| `caller_number` | Caller's phone number (system) | Agent asks for the number |
| `call_id` | Current call id (system) | Leave empty; webhook still logs the call |

## 3. Knowledge base tab
Upload all six files from `knowledge_base/`:
1. `01_hospital_info.md`
2. `02_departments_and_doctors.md`
3. `03_faqs.md`
4. `04_booking_policy.md`
5. `05_symptom_to_department_guide.md`
6. `06_emergency_red_flags.md`

Rasen freezes knowledge content when you publish, so re-publish after changing any file.

## 4. Integrations tab (tools)
Create the 8 webhook tools in `02_tools.md` and attach them to this agent. Store `AGENT_TOOL_SECRET` as the
`x-kifi-key` credential.

## 5. Call settings tab
| Setting | Value |
|---|---|
| Max call duration | 8 minutes (a booking takes 2–4) |
| Silence timeout | ~8 seconds → agent asks "Kya aap sun pa rahe hain?"; end after a second silence |
| End call | Allow the agent to end the call after the closing line |
| Transfer destinations | `Reception` → your test number (in a real hospital: the OPD desk). `Emergency desk` → a second test number (real: emergency line) |
| Recording | On, with the AI greeting as notice (check consent rules with Rasen/hospital before going live) |
| Webhook (call completed / failed / analyzed) | `https://YOUR-PROJECT-REF.supabase.co/functions/v1/rasen-webhook` (may be under Developers instead) |
| Post-call analysis / extraction (if offered) | Extract: outcome (booked / rescheduled / cancelled / info / emergency / transferred), department, booking_code |

## 6. Signals tab
Not described in the public docs. Ask Vivek what it tracks. Useful signals to request: booking success, transfers,
emergency detections, average call length.

## 7. Test, publish, connect
1. **Test agent** → run the scripts in `testing/kifi_test_plan.xlsx`.
2. **Publish** → creates a fixed version (you can roll back from Versions).
3. **Phone numbers** → assign the published agent to a number for inbound calls (number setup is through Rasen/the carrier; ask Vivek).
4. For demos without a number: use **Test agent** in the dashboard or a hosted test-call link (ask Vivek to enable it).
