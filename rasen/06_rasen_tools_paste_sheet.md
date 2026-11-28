# Rasen tools — paste sheet (booking agent, 8 tools)

Rasen → your agent → **Integrations** → **During the call** → **+ Add tool**. Make one tool per section below.

Project: `hblmegbvmacipqztcpnq` (URLs below are already filled in).

**Header, same for all 8:** name `x-kifi-key`, type **secret**. Create the secret once with your `AGENT_TOOL_SECRET` value and pick it on every tool.

If Rasen asks for parameters one by one instead of a JSON schema, use the table under each tool. Every parameter: location **body**, source **model** (the AI fills it).


---

## 1. `get_date_time`

| Field | Value |
|---|---|
| Name | `get_date_time` |
| Description | Get today's date, weekday and current time in Hyderabad. Use when the caller says a relative day and you are unsure of the date. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/get_date_time` |
| Header | `x-kifi-key` → your secret |
| Side effect | `none` |
| Retry | `automatic` |
| Timeout | default (8000 ms) |

**Parameters:** none.

JSON schema (if Rasen takes one box):

```json
{
  "type": "object",
  "properties": {},
  "required": []
}
```

---

## 2. `list_departments`

| Field | Value |
|---|---|
| Name | `list_departments` |
| Description | List hospital departments with their codes and what each treats. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/list_departments` |
| Header | `x-kifi-key` → your secret |
| Side effect | `none` |
| Retry | `automatic` |
| Timeout | default (8000 ms) |

**Parameters:** none.

JSON schema (if Rasen takes one box):

```json
{
  "type": "object",
  "properties": {},
  "required": []
}
```

---

## 3. `find_doctors`

| Field | Value |
|---|---|
| Name | `find_doctors` |
| Description | Find doctors by department, name or gender. Returns doctor_code, fee, languages, special interest and leave. Use when the caller names a doctor or wants a male/female doctor. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/find_doctors` |
| Header | `x-kifi-key` → your secret |
| Side effect | `none` |
| Retry | `automatic` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `department_code` | string | no | Department code One of: `GEN`, `CAR`, `ORT`, `NEU`, `GAS`, `PUL`, `NEP`, `URO`, `ENT`, `OPH`, `DEN`, `DER`, `PED`, `OBG`, `END`, `PSY`, `GSU`, `ONC`, `PHY`, `RHE` |
| `doctor_name` | string | no | Part of the doctor's name, e.g. Padmaja |
| `doctor_gender` | string | no | One of: `male`, `female` |

JSON schema (if Rasen takes one box):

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

---

## 4. `check_availability`

| Field | Value |
|---|---|
| Name | `check_availability` |
| Description | Get up to 3 free appointment slots. Give department_code OR doctor_code. Offer only what this returns. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/check_availability` |
| Header | `x-kifi-key` → your secret |
| Side effect | `none` |
| Retry | `automatic` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `department_code` | string | no | Department code, e.g. ORT for Orthopaedics One of: `GEN`, `CAR`, `ORT`, `NEU`, `GAS`, `PUL`, `NEP`, `URO`, `ENT`, `OPH`, `DEN`, `DER`, `PED`, `OBG`, `END`, `PSY`, `GSU`, `ONC`, `PHY`, `RHE` |
| `doctor_code` | string | no | Doctor code from find_doctors, e.g. DOC029 |
| `date` | string | no | today, tomorrow, day_after_tomorrow, a weekday name (monday), next monday, YYYY-MM-DD, or earliest |
| `time_preference` | string | no | One of: `morning`, `afternoon`, `evening`, `any` |
| `doctor_gender` | string | no | One of: `male`, `female` |
| `max_options` | integer | no | 1 to 6, default 3 |

JSON schema (if Rasen takes one box):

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

---

## 5. `book_appointment`

| Field | Value |
|---|---|
| Name | `book_appointment` |
| Description | Book the slot the caller chose, after confirming all details with them once. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/book_appointment` |
| Header | `x-kifi-key` → your secret |
| Side effect | `unknown` |
| Retry | `none` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `slot_ref` | string | yes | slot_ref exactly as returned by check_availability, e.g. DOC029-20261116-0900 |
| `phone` | string | yes | Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210 |
| `patient_name` | string | yes | Full name of the patient being seen |
| `patient_age` | integer | no | Patient age in years |
| `patient_gender` | string | no | One of: `male`, `female`, `other` |
| `relation` | string | no | Patient's relation to the caller One of: `self`, `child`, `parent`, `spouse`, `other` |
| `visit_type` | string | no | One of: `new`, `follow_up` |
| `reason` | string | no | Main problem in a few words, in the caller's words |
| `email` | string | no | Only if the caller asked for an email confirmation |
| `call_id` | string | no | The current call id, if available |

JSON schema (if Rasen takes one box):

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

---

## 6. `find_appointments`

| Field | Value |
|---|---|
| Name | `find_appointments` |
| Description | List upcoming appointments for a mobile number. Use when the caller doesn't have the booking code. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/find_appointments` |
| Header | `x-kifi-key` → your secret |
| Side effect | `none` |
| Retry | `automatic` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `phone` | string | yes | Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210 |

JSON schema (if Rasen takes one box):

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

---

## 7. `reschedule_appointment`

| Field | Value |
|---|---|
| Name | `reschedule_appointment` |
| Description | Move an existing appointment to a new slot. Gives a NEW booking code. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/reschedule_appointment` |
| Header | `x-kifi-key` → your secret |
| Side effect | `unknown` |
| Retry | `none` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `booking_code` | string | yes | Booking code such as KF48213 (letters and digits only) |
| `phone` | string | yes | Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210 |
| `new_slot_ref` | string | yes | slot_ref of the new slot from check_availability |
| `call_id` | string | no | The current call id, if available |

JSON schema (if Rasen takes one box):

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

---

## 8. `cancel_appointment`

| Field | Value |
|---|---|
| Name | `cancel_appointment` |
| Description | Cancel an appointment after the caller confirms. |
| Method | `POST` |
| URL | `https://hblmegbvmacipqztcpnq.supabase.co/functions/v1/agent-tools/cancel_appointment` |
| Header | `x-kifi-key` → your secret |
| Side effect | `unknown` |
| Retry | `none` |
| Timeout | default (8000 ms) |

**Parameters**

| Name | Type | Required | Description / allowed values |
|---|---|---|---|
| `booking_code` | string | yes | Booking code such as KF48213 (letters and digits only) |
| `phone` | string | yes | Patient's 10-digit Indian mobile number, digits only, e.g. 9876543210 |
| `reason` | string | no | Short reason, optional |

JSON schema (if Rasen takes one box):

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
