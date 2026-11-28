-- Kifi Hospital voice agent — schema
-- Run in Supabase: SQL Editor -> paste -> Run (or `supabase db push`). Run files in order 001 -> 004.

-- ---------- Settings ----------
create table if not exists public.hospital_settings (
  id                   int primary key default 1 check (id = 1),
  name                 text not null,
  address              text,
  landmark             text,
  reception_phone      text,
  emergency_phone      text,
  ambulance_phone      text,
  opd_hours            text,
  registration_fee     int  not null default 100,
  timezone             text not null default 'Asia/Kolkata',
  grace_minutes        int  not null default 15,   -- slot held this long after start time
  booking_window_days  int  not null default 14,   -- how far ahead callers can book
  min_lead_minutes     int  not null default 60,   -- same-day slots must be this far away
  max_active_per_phone int  not null default 3,    -- upcoming appointments per mobile number
  max_no_shows         int  not null default 3,    -- phone booking paused after this many no-shows
  updated_at           timestamptz not null default now()
);

-- ---------- Reference data ----------
create table if not exists public.departments (
  code         text primary key,
  name         text not null,
  name_hi      text,
  location     text,
  slot_minutes int  not null default 15 check (slot_minutes between 5 and 120),
  sunday_opd   boolean not null default false,
  description  text,
  services     text,
  is_active    boolean not null default true,
  sort_order   int
);

create table if not exists public.doctors (
  id                uuid primary key default gen_random_uuid(),
  code              text unique not null,
  full_name         text not null,
  gender            text check (gender in ('M','F','O')),
  department_code   text not null references public.departments(code),
  designation       text,
  qualification     text,
  experience_years  int,
  languages         text[] not null default array['English','Hindi'],
  consultation_fee  int  not null check (consultation_fee >= 0),
  slot_minutes      int  not null default 15 check (slot_minutes between 5 and 120),
  special_interests text,
  room              text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists doctors_department_idx on public.doctors(department_code);

create table if not exists public.doctor_schedules (
  id         bigserial primary key,
  doctor_id  uuid not null references public.doctors(id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6),  -- 0 = Sunday
  start_time time not null,
  end_time   time not null,
  check (end_time > start_time)
);
create index if not exists doctor_schedules_doctor_idx on public.doctor_schedules(doctor_id, weekday);

create table if not exists public.doctor_leaves (
  id         bigserial primary key,
  doctor_id  uuid not null references public.doctors(id) on delete cascade,
  start_date date not null,
  end_date   date not null,
  reason     text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.hospital_holidays (
  holiday_date date primary key,
  name         text not null
);

create table if not exists public.symptom_map (
  id              bigserial primary key,
  symptom_en      text not null,
  phrases_hi      text,
  department_code text references public.departments(code),
  is_red_flag     boolean not null default false,
  guidance        text
);

-- ---------- Slots ----------
create table if not exists public.slots (
  id         uuid primary key default gen_random_uuid(),
  doctor_id  uuid not null references public.doctors(id) on delete cascade,
  slot_date  date not null,
  start_time time not null,
  end_time   time not null,
  status     text not null default 'open' check (status in ('open','booked','blocked')),
  blocked_reason text check (blocked_reason in ('leave','holiday','inactive','manual')),
  created_at timestamptz not null default now(),
  unique (doctor_id, slot_date, start_time)
);
create index if not exists slots_date_status_idx on public.slots(slot_date, status);
create index if not exists slots_doctor_date_idx on public.slots(doctor_id, slot_date);

-- ---------- Patients & appointments ----------
create table if not exists public.patients (
  id            uuid primary key default gen_random_uuid(),
  phone         text unique not null,            -- normalised +91XXXXXXXXXX; the "account" for a family
  full_name     text,
  email         text,
  no_show_count int not null default 0,
  booking_paused boolean not null default false,  -- set automatically at max_no_shows; reception can clear it
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.appointments (
  id               uuid primary key default gen_random_uuid(),
  booking_code     text unique not null,         -- e.g. KF48213, read out on the call
  patient_id       uuid not null references public.patients(id),
  patient_name     text not null,                -- the person being seen (may differ from caller)
  patient_age      int check (patient_age between 0 and 120),
  patient_gender   text check (patient_gender in ('M','F','O')),
  relation         text not null default 'self', -- self, child, parent, spouse, other
  phone            text not null,
  email            text,
  doctor_id        uuid not null references public.doctors(id),
  department_code  text not null references public.departments(code),
  slot_id          uuid references public.slots(id),
  appt_date        date not null,
  start_time       time not null,
  end_time         time not null,
  visit_type       text not null default 'new' check (visit_type in ('new','follow_up')),
  reason           text,                         -- caller's words, short; not a diagnosis
  status           text not null default 'booked'
                   check (status in ('booked','confirmed','arrived','in_consultation','completed','no_show','cancelled','rescheduled')),
  source           text not null default 'voice_agent' check (source in ('voice_agent','reception','walk_in','portal')),
  reminder_status  text not null default 'pending' check (reminder_status in ('pending','confirmed','declined','no_answer','not_needed')),
  rasen_call_id    text,
  notes            text,
  arrived_at       timestamptz,
  cancelled_at     timestamptz,
  cancel_reason    text,
  rescheduled_from uuid references public.appointments(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists appointments_date_idx   on public.appointments(appt_date, status);
create index if not exists appointments_phone_idx  on public.appointments(phone);
create index if not exists appointments_doctor_idx on public.appointments(doctor_id, appt_date);
-- A slot can hold only one live appointment (the database itself prevents double booking)
create unique index if not exists appointments_one_live_per_slot
  on public.appointments(slot_id)
  where status in ('booked','confirmed','arrived','in_consultation','completed');

create table if not exists public.appointment_events (
  id             bigserial primary key,
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  from_status    text,
  to_status      text,
  actor          text,          -- 'voice_agent', 'system', or the staff user's email
  created_at     timestamptz not null default now()
);
create index if not exists appointment_events_appt_idx on public.appointment_events(appointment_id);

-- ---------- Calls ----------
create table if not exists public.call_logs (
  id               uuid primary key default gen_random_uuid(),
  rasen_call_id    text unique,
  direction        text,          -- inbound / outbound
  agent_name       text,
  phone            text,
  started_at       timestamptz,
  ended_at         timestamptz,
  duration_seconds int,
  status           text,          -- completed / failed / no_answer ...
  outcome          text,          -- booked / rescheduled / cancelled / info / emergency / transferred / dropped
  summary          text,
  transcript       text,
  recording_url    text,
  appointment_id   uuid references public.appointments(id),
  raw              jsonb,
  created_at       timestamptz not null default now()
);
create index if not exists call_logs_started_idx on public.call_logs(started_at desc);

-- ---------- Staff (portal users) ----------
create table if not exists public.staff_profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  email      text,
  role       text not null default 'reception' check (role in ('admin','reception')),
  created_at timestamptz not null default now()
);
