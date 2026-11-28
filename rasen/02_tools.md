# Agent tools (webhooks) — set up in Rasen > Agent > Integrations

Each tool is a **webhook tool** in Rasen. For every tool below, create a webhook tool with:

- **Name** and **Description**: copy exactly (the description tells the AI when to use it).
- **Method**: POST
- **URL**: `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/<tool name>` — replace YOUR-PROJECT-REF with your Supabase project reference.
- **Header / credential**: `x-kifi-key` = your AGENT_TOOL_SECRET (store it as a tool credential; Rasen keeps credentials write-only).
- **Parameters**: paste the JSON schema.

The same definitions are in `tools.json` if you prefer to register tools through Rasen's API.

Booking agent: attach the first 8 tools. Reminder agent: attach check_availability, reschedule_appointment, cancel_appointment and record_reminder_response.

Also add two **transfer destinations** in Call settings: `Reception` and `Emergency desk` (use your test phone numbers for the demo).

## `get_date_time`

**Description:** Get today's date, weekday and current time in Hyderabad. Use when the caller says a relative day and you are unsure of the date.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/get_date_time`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {},
  "required": []
}
```

## `list_departments`

**Description:** List hospital departments with their codes and what each treats.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/list_departments`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {},
  "required": []
}
```

## `find_doctors`

**Description:** Find doctors by department, name or gender. Returns doctor_code, fee, languages, special interest and leave. Use when the caller names a doctor or wants a male/female doctor.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/find_doctors`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "department_code": {
      "type": "string",
      "enum": [
        "GEN",
        "CAR",
        "ORT",
        "NEU",
        "GAS",
        "PUL",
        "NEP",
        "URO",
        "ENT",
        "OPH",
        "DEN",
        "DER",
        "PED",
        "OBG",
        "END",
        "PSY",
        "GSU",
        "ONC",
        "PHY",
        "RHE"
      ],
      "description": "Department code"
    },
    "doctor_name": {
      "type": "string",
      "description": "Part of the doctor's name, e.g. Padmaja"
    },
    "doctor_gender": {
      "type": "string",
      "enum": [
        "male",
        "female"
      ]
    }
  },
  "required": []
}
```

## `check_availability`

**Description:** Get up to 3 free appointment slots. Give department_code OR doctor_code. Offer only what this returns.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/check_availability`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "department_code": {
      "type": "string",
      "enum": [
        "GEN",
        "CAR",
        "ORT",
        "NEU",
        "GAS",
        "PUL",
        "NEP",
        "URO",
        "ENT",
        "OPH",
        "DEN",
        "DER",
        "PED",
        "OBG",
        "END",
        "PSY",
        "GSU",
        "ONC",
        "PHY",
        "RHE"
      ],
      "description": "Department code, e.g. ORT for Orthopaedics"
    },
    "doctor_code": {
      "type": "string",
      "description": "Doctor code from find_doctors, e.g. DOC029"
    },
    "date": {
      "type": "string",
      "description": "today, tomorrow, day_after_tomorrow, a weekday name (monday), next monday, YYYY-MM-DD, or earliest"
    },
    "time_preference": {
      "type": "string",
      "enum": [
        "morning",
        "afternoon",
        "evening",
        "any"
      ]
    },
    "doctor_gender": {
      "type": "string",
      "enum": [
        "male",
        "female"
      ]
    },
    "max_options": {
      "type": "integer",
      "description": "1 to 6, default 3"
    }
  },
  "required": []
}
```

## `book_appointment`

**Description:** Book the slot the caller chose, after confirming all details with them once.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/book_appointment`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "slot_ref": {
      "type": "string",
      "description": "slot_ref exactly as returned by check_availability, e.g. DOC029-20261116-0900"
    },
    "phone": {
      "type": "string",
      "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210"
    },
    "patient_name": {
      "type": "string",
      "description": "Full name of the patient being seen"
    },
    "patient_age": {
      "type": "integer",
      "description": "Patient age in years"
    },
    "patient_gender": {
      "type": "string",
      "enum": [
        "male",
        "female",
        "other"
      ]
    },
    "relation": {
      "type": "string",
      "enum": [
        "self",
        "child",
        "parent",
        "spouse",
        "other"
      ],
      "description": "Patient's relation to the caller"
    },
    "visit_type": {
      "type": "string",
      "enum": [
        "new",
        "follow_up"
      ]
    },
    "reason": {
      "type": "string",
      "description": "Main problem in a few words, in the caller's words"
    },
    "email": {
      "type": "string",
      "description": "Only if the caller asked for an email confirmation"
    },
    "call_id": {
      "type": "string",
      "description": "The current call id, if available"
    }
  },
  "required": [
    "slot_ref",
    "phone",
    "patient_name"
  ]
}
```

## `find_appointments`

**Description:** List upcoming appointments for a mobile number. Use when the caller doesn't have the booking code.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/find_appointments`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "phone": {
      "type": "string",
      "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210"
    }
  },
  "required": [
    "phone"
  ]
}
```

## `reschedule_appointment`

**Description:** Move an existing appointment to a new slot. Gives a NEW booking code.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/reschedule_appointment`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "booking_code": {
      "type": "string",
      "description": "Booking code such as KF48213 (letters and digits only)"
    },
    "phone": {
      "type": "string",
      "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210"
    },
    "new_slot_ref": {
      "type": "string",
      "description": "slot_ref of the new slot from check_availability"
    },
    "call_id": {
      "type": "string",
      "description": "The current call id, if available"
    }
  },
  "required": [
    "booking_code",
    "phone",
    "new_slot_ref"
  ]
}
```

## `cancel_appointment`

**Description:** Cancel an appointment after the caller confirms.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/cancel_appointment`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "booking_code": {
      "type": "string",
      "description": "Booking code such as KF48213 (letters and digits only)"
    },
    "phone": {
      "type": "string",
      "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210"
    },
    "reason": {
      "type": "string",
      "description": "Short reason, optional"
    }
  },
  "required": [
    "booking_code",
    "phone"
  ]
}
```

## `record_reminder_response`

**Description:** REMINDER AGENT ONLY. Save whether the patient will come.

**URL:** `https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/record_reminder_response`

**Parameters (JSON schema):**

```json
{
  "type": "object",
  "properties": {
    "booking_code": {
      "type": "string",
      "description": "Booking code such as KF48213 (letters and digits only)"
    },
    "phone": {
      "type": "string",
      "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210"
    },
    "response": {
      "type": "string",
      "enum": [
        "confirmed",
        "declined",
        "no_answer"
      ]
    }
  },
  "required": [
    "booking_code",
    "phone",
    "response"
  ]
}
```

## Test a tool before attaching it

```bash
curl -s -X POST https://YOUR-PROJECT-REF.supabase.co/functions/v1/agent-tools/check_availability \
  -H 'Content-Type: application/json' -H 'x-kifi-key: YOUR_SECRET' \
  -d '{"department_code":"ORT","date":"tomorrow","time_preference":"morning"}'
```

A good answer has `"ok": true` and up to three `options`, each with a `slot_ref`.
