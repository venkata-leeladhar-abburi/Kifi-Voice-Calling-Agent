# Rasen tools — JSON to paste (8 tools)

For each tool: Integrations → During the call → **+ Add tool** → **Edit as JSON** → Cmd+A → paste → back in the form,
**+ Add header** `x-kifi-key` (secret) → **Add tool**.

---

## 1. `get_date_time`

```json
{
  "name": "get_date_time",
  "description": "Get today's date, weekday and current time in Hyderabad. Use when the caller says a relative day and you are unsure of the date.",
  "kind": "webhook",
  "side_effect": "none",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/get_date_time",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

---

## 2. `list_departments`

```json
{
  "name": "list_departments",
  "description": "List hospital departments with their codes and what each treats.",
  "kind": "webhook",
  "side_effect": "none",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/list_departments",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

---

## 3. `find_doctors`

```json
{
  "name": "find_doctors",
  "description": "Find doctors by department, name or gender. Returns doctor_code, fee, languages, special interest and leave. Use when the caller names a doctor or wants a male/female doctor.",
  "kind": "webhook",
  "side_effect": "none",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/find_doctors",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "department_code",
        "description": "Department code. Codes: GEN General Medicine, CAR Cardiology, ORT Orthopaedics, NEU Neurology, GAS Gastroenterology, PUL Pulmonology, NEP Nephrology, URO Urology, ENT Ear Nose Throat, OPH Ophthalmology, DEN Dental, DER Dermatology, PED Paediatrics, OBG Obstetrics and Gynaecology, END Endocrinology, PSY Psychiatry, GSU General Surgery, ONC Oncology, PHY Physiotherapy, RHE Rheumatology.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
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
          ]
        }
      },
      {
        "name": "doctor_name",
        "description": "Part of the doctor's name, e.g. Padmaja",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "doctor_gender",
        "description": "Only if the caller wants a male or a female doctor.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "male",
            "female"
          ]
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `department_code`: Department code. Codes: GEN General Medicine, CAR Cardiology, ORT Orthopaedics, NEU Neurology, GAS Gastroenterology, PUL Pulmonology, NEP Nephrology, URO Urology, ENT Ear Nose Throat, OPH Ophthalmology, DEN Dental, DER Dermatology, PED Paediatrics, OBG Obstetrics and Gynaecology, END Endocrinology, PSY Psychiatry, GSU General Surgery, ONC Oncology, PHY Physiotherapy, RHE Rheumatology.
- `doctor_name`: Part of the doctor's name, e.g. Padmaja
- `doctor_gender`: Only if the caller wants a male or a female doctor.

---

## 4. `check_availability`

```json
{
  "name": "check_availability",
  "description": "Get up to 3 free appointment slots. Give department_code OR doctor_code. Offer only what this returns.",
  "kind": "webhook",
  "side_effect": "none",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/check_availability",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "department_code",
        "description": "Department code. Codes: GEN General Medicine, CAR Cardiology, ORT Orthopaedics, NEU Neurology, GAS Gastroenterology, PUL Pulmonology, NEP Nephrology, URO Urology, ENT Ear Nose Throat, OPH Ophthalmology, DEN Dental, DER Dermatology, PED Paediatrics, OBG Obstetrics and Gynaecology, END Endocrinology, PSY Psychiatry, GSU General Surgery, ONC Oncology, PHY Physiotherapy, RHE Rheumatology. Give this OR doctor_code.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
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
          ]
        }
      },
      {
        "name": "doctor_code",
        "description": "Doctor code from find_doctors, e.g. DOC029",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "date",
        "description": "today, tomorrow, day_after_tomorrow, a weekday name (monday), next monday, YYYY-MM-DD, or earliest",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "time_preference",
        "description": "Part of the day the caller prefers: morning, afternoon, evening, or any if they have no preference.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "morning",
            "afternoon",
            "evening",
            "any"
          ]
        }
      },
      {
        "name": "doctor_gender",
        "description": "Only if the caller wants a male or a female doctor.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "male",
            "female"
          ]
        }
      },
      {
        "name": "max_options",
        "description": "1 to 6, default 3",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "integer"
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `department_code`: Department code. Codes: GEN General Medicine, CAR Cardiology, ORT Orthopaedics, NEU Neurology, GAS Gastroenterology, PUL Pulmonology, NEP Nephrology, URO Urology, ENT Ear Nose Throat, OPH Ophthalmology, DEN Dental, DER Dermatology, PED Paediatrics, OBG Obstetrics and Gynaecology, END Endocrinology, PSY Psychiatry, GSU General Surgery, ONC Oncology, PHY Physiotherapy, RHE Rheumatology. Give this OR doctor_code.
- `doctor_code`: Doctor code from find_doctors, e.g. DOC029
- `date`: today, tomorrow, day_after_tomorrow, a weekday name (monday), next monday, YYYY-MM-DD, or earliest
- `time_preference`: Part of the day the caller prefers: morning, afternoon, evening, or any if they have no preference.
- `doctor_gender`: Only if the caller wants a male or a female doctor.
- `max_options`: 1 to 6, default 3

---

## 5. `book_appointment`

```json
{
  "name": "book_appointment",
  "description": "Book the slot the caller chose, after confirming all details with them once.",
  "kind": "webhook",
  "side_effect": "unknown",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/book_appointment",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "slot_ref",
        "description": "slot_ref exactly as returned by check_availability, e.g. DOC029-20261116-0900",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "phone",
        "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "patient_name",
        "description": "Full name of the patient being seen",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "patient_age",
        "description": "Patient age in years",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "integer"
        }
      },
      {
        "name": "patient_gender",
        "description": "Patient's gender. Ask only if it is not clear from the name.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "male",
            "female",
            "other"
          ]
        }
      },
      {
        "name": "relation",
        "description": "Patient's relation to the caller",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "self",
            "child",
            "parent",
            "spouse",
            "other"
          ]
        }
      },
      {
        "name": "visit_type",
        "description": "new for a first visit to this doctor, follow_up for a repeat visit to the same doctor.",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "new",
            "follow_up"
          ]
        }
      },
      {
        "name": "reason",
        "description": "Main problem in a few words, in the caller's words",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "email",
        "description": "Only if the caller asked for an email confirmation",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `slot_ref`: slot_ref exactly as returned by check_availability, e.g. DOC029-20261116-0900
- `phone`: Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210
- `patient_name`: Full name of the patient being seen
- `patient_age`: Patient age in years
- `patient_gender`: Patient's gender. Ask only if it is not clear from the name.
- `relation`: Patient's relation to the caller
- `visit_type`: new for a first visit to this doctor, follow_up for a repeat visit to the same doctor.
- `reason`: Main problem in a few words, in the caller's words
- `email`: Only if the caller asked for an email confirmation

---

## 6. `find_appointments`

```json
{
  "name": "find_appointments",
  "description": "List upcoming appointments for a mobile number. Use when the caller doesn't have the booking code.",
  "kind": "webhook",
  "side_effect": "none",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/find_appointments",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "phone",
        "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `phone`: Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210

---

## 7. `reschedule_appointment`

```json
{
  "name": "reschedule_appointment",
  "description": "Move an existing appointment to a new slot. Gives a NEW booking code.",
  "kind": "webhook",
  "side_effect": "unknown",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/reschedule_appointment",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "booking_code",
        "description": "Booking code such as KF48213 (letters and digits only)",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "phone",
        "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "new_slot_ref",
        "description": "slot_ref of the new slot from check_availability",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `booking_code`: Booking code such as KF48213 (letters and digits only)
- `phone`: Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210
- `new_slot_ref`: slot_ref of the new slot from check_availability

---

## 8. `cancel_appointment`

```json
{
  "name": "cancel_appointment",
  "description": "Cancel an appointment after the caller confirms.",
  "kind": "webhook",
  "side_effect": "unknown",
  "retry_posture": "none",
  "deadline_ms": 10000,
  "max_response_bytes": 32768,
  "webhook": {
    "url_template": "https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/cancel_appointment",
    "method": "POST",
    "content_type": "application/json",
    "parameters": [
      {
        "name": "booking_code",
        "description": "Booking code such as KF48213 (letters and digits only)",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "phone",
        "description": "Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210",
        "value_type": "llm_prompt",
        "location": "body",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "reason",
        "description": "Short reason, optional",
        "value_type": "llm_prompt",
        "location": "body",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ],
    "headers": [],
    "effect_id_placement": "none",
    "effect_id_name": null
  }
}
```

If typing in the form instead, the field descriptions are:

- `booking_code`: Booking code such as KF48213 (letters and digits only)
- `phone`: Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210
- `reason`: Short reason, optional
