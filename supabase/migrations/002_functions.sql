-- Kifi Hospital voice agent — functions, triggers, security
-- All times are India Standard Time. Agent-facing functions are callable only with the service role key
-- (used by the Edge Function). Staff functions are callable by logged-in portal users who are in staff_profiles.

-- =====================================================================
-- Helpers
-- =====================================================================
create or replace function public.now_ist() returns timestamp
language sql stable as $$ select (now() at time zone 'Asia/Kolkata') $$;

create or replace function public.today_ist() returns date
language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create or replace function public.fmt_time(t time) returns text
language sql immutable as $$ select to_char(date '2000-01-01' + t, 'FMHH12:MI AM') $$;

create or replace function public.fmt_date(d date) returns text
language sql immutable as $$ select to_char(d, 'FMDay, FMDD FMMonth') $$;

-- Accepts 98765 43210, +91-9876543210, 09876543210 ... returns +919876543210, or null if not a valid Indian mobile
create or replace function public.normalize_phone(p text) returns text
language plpgsql immutable as $$
declare d text;
begin
  d := regexp_replace(coalesce(p, ''), '\D', '', 'g');
  if length(d) > 10 then d := right(d, 10); end if;
  if d !~ '^[6-9][0-9]{9}$' then return null; end if;
  return '+91' || d;
end $$;

-- "KF 4 8 2 1 3", "kf-48213" or "48213" -> KF48213
create or replace function public.normalize_booking_code(p text) returns text
language plpgsql immutable as $$
declare c text := upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if c ~ '^[0-9]{5}$' then c := 'KF' || c; end if;
  return c;
end $$;

-- today / tomorrow / day_after_tomorrow / monday / next monday / 2026-11-20 -> date (IST). null if not understood.
create or replace function public.resolve_date(p text) returns date
language plpgsql stable as $$
declare
  v text := lower(trim(coalesce(p, '')));
  t date := public.today_ist();
  is_next boolean := false;
  target int;
  diff int;
begin
  if v in ('', 'earliest', 'any', 'asap', 'soonest', 'today', 'aaj') then return t; end if;
  if v in ('tomorrow', 'kal') then return t + 1; end if;
  if v in ('day_after_tomorrow', 'day after tomorrow', 'parson', 'parso') then return t + 2; end if;
  if v like 'next %' then is_next := true; v := trim(substr(v, 6)); end if;
  target := case v
    when 'sunday' then 0 when 'monday' then 1 when 'tuesday' then 2 when 'wednesday' then 3
    when 'thursday' then 4 when 'friday' then 5 when 'saturday' then 6
    when 'ravivar' then 0 when 'somvar' then 1 when 'mangalvar' then 2 when 'budhvar' then 3
    when 'guruvar' then 4 when 'shukravar' then 5 when 'shanivar' then 6
    else null end;
  if target is not null then
    diff := (target - extract(dow from t)::int + 7) % 7;
    if is_next and diff = 0 then diff := 7; end if;
    return t + diff;
  end if;
  begin
    return v::date;
  exception when others then
    return null;
  end;
end $$;

create or replace function public.current_actor() returns text
language sql stable as $$
  select coalesce(
    nullif(current_setting('kifi.actor', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email'),
    'system')
$$;

create or replace function public.new_booking_code() returns text
language plpgsql volatile as $$
declare c text;
begin
  loop
    c := 'KF' || (floor(random() * 90000) + 10000)::int::text;
    exit when not exists (select 1 from public.appointments where booking_code = c);
  end loop;
  return c;
end $$;

create or replace function public.spoken_code(c text) returns text
language sql immutable as $$ select array_to_string(regexp_split_to_array(c, ''), ' ') $$;

-- Accepts a slot uuid or a short reference DOC029-20261116-0900 (what the agent sees) and returns the slot id
create or replace function public.resolve_slot(p text) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v text := upper(trim(coalesce(p, ''))); m text[]; sid uuid;
begin
  if v ~ '^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$' then return v::uuid; end if;
  m := regexp_match(v, '^(DOC[0-9]{3})-?([0-9]{8})-?([0-9]{4})$');
  if m is null then return null; end if;
  select s.id into sid from slots s join doctors d on d.id = s.doctor_id
  where d.code = m[1] and s.slot_date = to_date(m[2], 'YYYYMMDD') and s.start_time = to_timestamp(m[3], 'HH24MI')::time;
  return sid;
end $$;

create or replace function public.slot_ref(doctor_code text, d date, t time) returns text
language sql immutable as $$ select doctor_code || '-' || to_char(d, 'YYYYMMDD') || '-' || to_char(date '2000-01-01' + t, 'HH24MI') $$;

create or replace function public.err(code text, msg text) returns jsonb
language sql immutable as $$ select jsonb_build_object('ok', false, 'error', code, 'message', msg) $$;

-- =====================================================================
-- Timestamps and status side-effects
-- =====================================================================
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

drop trigger if exists doctors_touch on public.doctors;
create trigger doctors_touch before update on public.doctors for each row execute function public.touch_updated_at();
drop trigger if exists patients_touch on public.patients;
create trigger patients_touch before update on public.patients for each row execute function public.touch_updated_at();

create or replace function public.appointments_before() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'arrived' and new.arrived_at is null then new.arrived_at := now(); end if;
    if new.status in ('cancelled', 'rescheduled') and new.cancelled_at is null then new.cancelled_at := now(); end if;
  end if;
  return new;
end $$;

create or replace function public.appointments_after() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  live text[] := array['booked','confirmed','arrived','in_consultation','completed'];
  max_ns int;
begin
  select max_no_shows into max_ns from hospital_settings where id = 1;
  max_ns := coalesce(max_ns, 3);

  if tg_op = 'INSERT' then
    if new.slot_id is not null and new.status = any(live) then
      update slots set status = 'booked', blocked_reason = null where id = new.slot_id;
    end if;
    insert into appointment_events(appointment_id, from_status, to_status, actor)
    values (new.id, null, new.status, coalesce(nullif(current_setting('kifi.actor', true), ''), new.source));
    return new;
  end if;

  if new.status is distinct from old.status then
    -- free the slot when a live appointment is cancelled or moved
    if new.slot_id is not null and old.status = any(live) and not (new.status = any(live)) and new.status <> 'no_show' then
      update slots set status = 'open', blocked_reason = null where id = new.slot_id and status = 'booked';
    end if;
    -- re-take the slot if staff revive a cancelled appointment
    if new.slot_id is not null and new.status = any(live) and not (old.status = any(live)) then
      update slots set status = 'booked', blocked_reason = null where id = new.slot_id;
    end if;
    -- no-show counter and booking pause
    if new.status = 'no_show' and old.status <> 'no_show' then
      update patients set no_show_count = no_show_count + 1,
                          booking_paused = booking_paused or (no_show_count + 1 >= max_ns)
      where id = new.patient_id;
    elsif old.status = 'no_show' and new.status <> 'no_show' then
      update patients set no_show_count = greatest(no_show_count - 1, 0) where id = new.patient_id;
    end if;
    insert into appointment_events(appointment_id, from_status, to_status, actor)
    values (new.id, old.status, new.status, public.current_actor());
  end if;
  return new;
end $$;

drop trigger if exists appointments_before_trg on public.appointments;
create trigger appointments_before_trg before insert or update on public.appointments
  for each row execute function public.appointments_before();
drop trigger if exists appointments_after_trg on public.appointments;
create trigger appointments_after_trg after insert or update on public.appointments
  for each row execute function public.appointments_after();

-- =====================================================================
-- Slots
-- =====================================================================
-- Blocks open future slots that fall on leave, holidays or inactive doctors; reopens ones whose reason is gone.
-- Manually blocked slots (blocked_reason = 'manual') are never touched.
create or replace function public.refresh_slot_blocks() returns void
language plpgsql security definer set search_path = public as $$
begin
  update slots sl set status = 'open', blocked_reason = null
  where sl.status = 'blocked' and sl.blocked_reason in ('leave', 'holiday', 'inactive')
    and sl.slot_date >= today_ist()
    and not exists (select 1 from hospital_holidays h where h.holiday_date = sl.slot_date)
    and not exists (select 1 from doctor_leaves l where l.doctor_id = sl.doctor_id and sl.slot_date between l.start_date and l.end_date)
    and exists (select 1 from doctors d where d.id = sl.doctor_id and d.is_active);

  update slots sl set status = 'blocked',
    blocked_reason = case
      when exists (select 1 from hospital_holidays h where h.holiday_date = sl.slot_date) then 'holiday'
      when exists (select 1 from doctor_leaves l where l.doctor_id = sl.doctor_id and sl.slot_date between l.start_date and l.end_date) then 'leave'
      else 'inactive' end
  where sl.status = 'open' and sl.slot_date >= today_ist()
    and (exists (select 1 from hospital_holidays h where h.holiday_date = sl.slot_date)
      or exists (select 1 from doctor_leaves l where l.doctor_id = sl.doctor_id and sl.slot_date between l.start_date and l.end_date)
      or exists (select 1 from doctors d where d.id = sl.doctor_id and not d.is_active));
end $$;

create or replace function public.trg_refresh_slot_blocks() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform refresh_slot_blocks(); return null; end $$;

drop trigger if exists leaves_refresh on public.doctor_leaves;
create trigger leaves_refresh after insert or update or delete on public.doctor_leaves
  for each statement execute function public.trg_refresh_slot_blocks();
drop trigger if exists holidays_refresh on public.hospital_holidays;
create trigger holidays_refresh after insert or update or delete on public.hospital_holidays
  for each statement execute function public.trg_refresh_slot_blocks();
drop trigger if exists doctors_active_refresh on public.doctors;
create trigger doctors_active_refresh after update of is_active on public.doctors
  for each statement execute function public.trg_refresh_slot_blocks();

-- Creates open slots from the weekly schedules for the next p_days days. Safe to run any number of times.
create or replace function public.generate_slots(p_days int default 14) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into slots (doctor_id, slot_date, start_time, end_time)
  select s.doctor_id, d::date, t::time, (t + make_interval(mins => doc.slot_minutes))::time
  from generate_series(today_ist()::timestamp, (today_ist() + p_days - 1)::timestamp, interval '1 day') d
  join doctor_schedules s on s.weekday = extract(dow from d)::int
  join doctors doc on doc.id = s.doctor_id and doc.is_active
  join departments dep on dep.code = doc.department_code and dep.is_active
  cross join lateral generate_series(d + s.start_time,
                                     d + s.end_time - make_interval(mins => doc.slot_minutes),
                                     make_interval(mins => doc.slot_minutes)) t
  where not exists (select 1 from hospital_holidays h where h.holiday_date = d::date)
    and not exists (select 1 from doctor_leaves l where l.doctor_id = s.doctor_id and d::date between l.start_date and l.end_date)
  on conflict (doctor_id, slot_date, start_time) do nothing;
  get diagnostics n = row_count;
  perform refresh_slot_blocks();
  return n;
end $$;

-- Marks booked/confirmed appointments as no-show once the grace period has passed. Run every 10 minutes (004_cron.sql).
create or replace function public.mark_no_shows() returns int
language plpgsql security definer set search_path = public as $$
declare n int; g int;
begin
  perform set_config('kifi.actor', 'system', true);
  select grace_minutes into g from hospital_settings where id = 1;
  update appointments set status = 'no_show'
  where status in ('booked', 'confirmed') and slot_id is not null
    and (appt_date + start_time + make_interval(mins => coalesce(g, 15))) < now_ist();
  get diagnostics n = row_count;
  return n;
end $$;

-- =====================================================================
-- Agent tools (called by the Edge Function with the service role key)
-- Every function returns jsonb with ok, message (a sentence the agent can rely on) and data.
-- =====================================================================
create or replace function public.agent_get_date_time() returns jsonb
language sql stable as $$
  select jsonb_build_object('ok', true,
    'date', today_ist(), 'weekday', trim(to_char(today_ist(), 'Day')), 'time', to_char(now_ist(), 'FMHH12:MI AM'),
    'message', format('Today is %s, %s. Current time in Hyderabad is %s.',
                      trim(to_char(today_ist(), 'Day')), to_char(today_ist(), 'FMDD FMMonth YYYY'), to_char(now_ist(), 'FMHH12:MI AM')))
$$;

create or replace function public.agent_list_departments() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true,
    'departments', coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'treats', description,
                                                         'sunday_opd', sunday_opd, 'location', location) order by sort_order), '[]'::jsonb),
    'message', 'These are the departments. Use the code when checking availability.')
  from departments where is_active
$$;

create or replace function public.agent_find_doctors(p_department_code text default null, p_name text default null, p_gender text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'doctor_code', d.code, 'name', d.full_name, 'department', dep.name, 'department_code', dep.code,
           'designation', d.designation, 'qualification', d.qualification, 'experience_years', d.experience_years,
           'languages', d.languages, 'fee', d.consultation_fee, 'special_interest', d.special_interests,
           'gender', d.gender,
           'on_leave_until', (select max(l.end_date) from doctor_leaves l where l.doctor_id = d.id
                              and today_ist() between l.start_date and l.end_date))
         order by dep.sort_order, d.code), '[]'::jsonb)
  into res
  from doctors d join departments dep on dep.code = d.department_code
  where d.is_active
    and (p_department_code is null or d.department_code = upper(p_department_code))
    and (p_gender is null or d.gender = upper(left(p_gender, 1)))
    and (p_name is null or d.full_name ilike '%' || regexp_replace(p_name, '^\s*(dr\.?|doctor)\s*', '', 'i') || '%');
  return jsonb_build_object('ok', true, 'doctors', res,
    'message', case when jsonb_array_length(res) = 0
                    then 'No matching doctor found. Ask the caller to repeat the name or offer the department instead.'
                    else format('%s doctor(s) found.', jsonb_array_length(res)) end);
end $$;

create or replace function public.agent_check_availability(
  p_department_code text default null,
  p_doctor_code     text default null,
  p_date            text default null,   -- today / tomorrow / monday / 2026-11-20 / earliest
  p_time_pref       text default 'any',  -- morning / afternoon / evening / any
  p_doctor_gender   text default null,
  p_limit           int  default 3)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  cfg hospital_settings;
  req date;
  pref text := lower(coalesce(nullif(p_time_pref, ''), 'any'));
  opts jsonb;
  on_req boolean;
  leave_note text := null;
begin
  select * into cfg from hospital_settings where id = 1;
  if p_department_code is null and p_doctor_code is null then
    return err('need_department_or_doctor', 'Ask which department or doctor the caller wants before checking availability.');
  end if;
  req := resolve_date(p_date);
  if req is null then
    return err('bad_date', 'Could not understand the date. Use today, tomorrow, a weekday name, or YYYY-MM-DD.');
  end if;
  if req < today_ist() then
    return err('past_date', 'That date has already passed. Ask for a date from today onwards.');
  end if;
  if req > today_ist() + cfg.booking_window_days then
    return err('too_far', format('Bookings open only %s days ahead (until %s). Ask for an earlier date.',
                                 cfg.booking_window_days, fmt_date(today_ist() + cfg.booking_window_days)));
  end if;
  if pref not in ('any', 'morning', 'afternoon', 'evening') then pref := 'any'; end if;

  if p_doctor_code is not null then
    select format('%s is on leave from %s to %s.', d.full_name, fmt_date(l.start_date), fmt_date(l.end_date))
    into leave_note
    from doctor_leaves l join doctors d on d.id = l.doctor_id
    where d.code = upper(p_doctor_code) and l.end_date >= req and l.start_date <= req + 3
    order by l.start_date limit 1;
  end if;

  with candidates as (
    select sl.id, sl.slot_date, sl.start_time, d.code, d.full_name, d.designation, d.consultation_fee, dep.name as dept,
           case when sl.start_time < '12:00' then 1 when sl.start_time < '17:00' then 2 else 3 end as part
    from slots sl
    join doctors d on d.id = sl.doctor_id and d.is_active
    join departments dep on dep.code = d.department_code
    where sl.status = 'open'
      and sl.slot_date between req and today_ist() + cfg.booking_window_days
      and (sl.slot_date + sl.start_time) >= now_ist() + make_interval(mins => cfg.min_lead_minutes)
      and (p_doctor_code is null or d.code = upper(p_doctor_code))
      and (p_department_code is null or d.department_code = upper(p_department_code))
      and (p_doctor_gender is null or d.gender = upper(left(p_doctor_gender, 1)))
      and (pref = 'any'
        or (pref = 'morning' and sl.start_time < '12:00')
        or (pref = 'afternoon' and sl.start_time >= '12:00' and sl.start_time < '17:00')
        or (pref = 'evening' and sl.start_time >= '17:00'))
  ), spread as (   -- earliest slot per doctor, per day, per part of day: keeps the choices varied
    select distinct on (slot_date, code, part) * from candidates order by slot_date, code, part, start_time
  ), picked as (
    select * from spread order by slot_date, start_time limit greatest(1, least(coalesce(p_limit, 3), 6))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'slot_ref', slot_ref(code, slot_date, start_time), 'doctor_code', code, 'doctor_name', full_name, 'designation', designation,
           'department', dept, 'fee', consultation_fee, 'date', slot_date, 'date_spoken', fmt_date(slot_date),
           'time', fmt_time(start_time)) order by slot_date, start_time), '[]'::jsonb),
         coalesce(bool_or(slot_date = req), false)
  into opts, on_req
  from picked;

  if jsonb_array_length(opts) = 0 then
    return jsonb_build_object('ok', true, 'options', opts, 'requested_date', req, 'requested_date_has_slots', false,
      'doctor_leave_note', leave_note,
      'message', coalesce(leave_note || ' ', '') ||
                 format('No open slots from %s for the next %s days with these filters. Offer another doctor in the same department, another time of day, or transfer to reception.',
                        fmt_date(req), cfg.booking_window_days));
  end if;

  return jsonb_build_object('ok', true, 'options', opts, 'requested_date', req, 'requested_date_has_slots', on_req,
    'doctor_leave_note', leave_note,
    'message', coalesce(leave_note || ' ', '') ||
               case when on_req then 'Offer these options exactly as given (doctor, day, time). Never invent other times.'
                    else format('Nothing free on %s. These are the next available options; offer them exactly as given.', fmt_date(req)) end);
end $$;

-- Core booking used by every path (agent, reschedule, reception).
create or replace function public._book_slot(
  p_slot_id uuid, p_phone text, p_patient_name text, p_patient_age int, p_patient_gender text,
  p_relation text, p_visit_type text, p_reason text, p_email text, p_source text, p_call_id text,
  p_rescheduled_from uuid default null, p_skip_limits boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cfg hospital_settings; sl slots; doc doctors; dep departments; pat patients; appt appointments; ex appointments;
  ph text; nm text; active_count int; is_new_patient boolean; g text; reg_fee int;
begin
  select * into cfg from hospital_settings where id = 1;
  ph := normalize_phone(p_phone);
  if ph is null then
    return err('invalid_phone', 'The mobile number is not valid. Ask for the 10-digit mobile number again and read it back digit by digit.');
  end if;
  nm := initcap(trim(coalesce(p_patient_name, '')));
  if nm = '' then return err('missing_name', 'Ask for the patient''s name before booking.'); end if;

  select * into sl from slots where id = p_slot_id for update;
  if not found then return err('slot_not_found', 'That slot does not exist. Check availability again.'); end if;
  if sl.status <> 'open' then
    return err('slot_taken', 'Sorry, that slot was just taken by someone else. Check availability again and offer the next options.');
  end if;
  if (sl.slot_date + sl.start_time) < now_ist() + make_interval(mins => cfg.min_lead_minutes) then
    return err('too_soon', format('That time is less than %s minutes away. Offer a later slot.', cfg.min_lead_minutes));
  end if;

  select * into doc from doctors where id = sl.doctor_id;
  select * into dep from departments where code = doc.department_code;

  insert into patients (phone, full_name, email)
  values (ph, case when coalesce(p_relation, 'self') = 'self' then nm end, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone) do update
    set email = coalesce(excluded.email, patients.email),
        full_name = coalesce(patients.full_name, excluded.full_name)
  returning * into pat;

  if pat.booking_paused and not p_skip_limits then
    return err('booking_paused', 'Phone booking is paused for this mobile number because of missed appointments. The patient can still walk in. Offer to transfer the caller to reception.');
  end if;

  select * into ex from appointments
  where phone = ph and lower(patient_name) = lower(nm) and doctor_id = doc.id and appt_date = sl.slot_date
    and status in ('booked', 'confirmed') and (p_rescheduled_from is null or id <> p_rescheduled_from)
  limit 1;
  if found then
    return jsonb_build_object('ok', false, 'error', 'duplicate', 'existing_booking_code', ex.booking_code,
      'message', format('%s already has an appointment with %s on %s at %s (booking code %s). Do not book again; offer to reschedule that one instead.',
                        nm, doc.full_name, fmt_date(ex.appt_date), fmt_time(ex.start_time), spoken_code(ex.booking_code)));
  end if;

  if not p_skip_limits and p_rescheduled_from is null then
    select count(*) into active_count from appointments
    where phone = ph and status in ('booked', 'confirmed') and (appt_date + start_time) > now_ist();
    if active_count >= cfg.max_active_per_phone then
      return err('too_many_bookings', format('This mobile number already has %s upcoming appointments, the maximum. Offer to cancel or reschedule one, or transfer to reception.', active_count));
    end if;
  end if;

  is_new_patient := not exists (select 1 from appointments where phone = ph and lower(patient_name) = lower(nm)
                                and status in ('arrived', 'in_consultation', 'completed'));
  reg_fee := case when is_new_patient then cfg.registration_fee else 0 end;
  g := case lower(left(coalesce(p_patient_gender, ''), 1)) when 'm' then 'M' when 'f' then 'F' when '' then null else 'O' end;

  insert into appointments (booking_code, patient_id, patient_name, patient_age, patient_gender, relation, phone, email,
                            doctor_id, department_code, slot_id, appt_date, start_time, end_time, visit_type, reason,
                            source, rasen_call_id, rescheduled_from)
  values (new_booking_code(), pat.id, nm, p_patient_age, g, coalesce(nullif(lower(p_relation), ''), 'self'), ph,
          nullif(trim(coalesce(p_email, '')), ''), doc.id, doc.department_code, sl.id, sl.slot_date, sl.start_time,
          sl.end_time, case when p_visit_type = 'follow_up' then 'follow_up' else 'new' end, left(p_reason, 300),
          coalesce(p_source, 'voice_agent'), p_call_id, p_rescheduled_from)
  returning * into appt;

  return jsonb_build_object(
    'ok', true,
    'appointment_id', appt.id,
    'booking_code', appt.booking_code,
    'booking_code_spoken', spoken_code(appt.booking_code),
    'patient_name', appt.patient_name,
    'doctor_name', doc.full_name,
    'department', dep.name,
    'date', appt.appt_date,
    'date_spoken', fmt_date(appt.appt_date),
    'time', fmt_time(appt.start_time),
    'arrive_by', fmt_time(appt.start_time - interval '15 minutes'),
    'location', dep.location,
    'room', doc.room,
    'consultation_fee', doc.consultation_fee,
    'registration_fee', reg_fee,
    'total_payable_at_counter', doc.consultation_fee + reg_fee,
    'email', appt.email,
    'message', format('Booked. Booking code %s. %s with %s (%s) on %s at %s. Ask them to arrive by %s at %s. Pay %s rupees at the billing counter on arrival%s. The slot is held for %s minutes after the appointment time.',
                      spoken_code(appt.booking_code), appt.patient_name, doc.full_name, dep.name, fmt_date(appt.appt_date),
                      fmt_time(appt.start_time), fmt_time(appt.start_time - interval '15 minutes'), dep.location,
                      doc.consultation_fee + reg_fee,
                      case when reg_fee > 0 then format(' (%s consultation + %s one-time registration)', doc.consultation_fee, reg_fee) else '' end,
                      cfg.grace_minutes));
end $$;

create or replace function public.agent_book_appointment(
  p_slot text, p_phone text, p_patient_name text, p_patient_age int default null, p_patient_gender text default null,
  p_relation text default 'self', p_visit_type text default 'new', p_reason text default null, p_email text default null,
  p_call_id text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform set_config('kifi.actor', 'voice_agent', true);
  if resolve_slot(p_slot) is null then
    return err('slot_not_found', 'That slot reference is not valid. Check availability again and use the slot_ref exactly as returned.');
  end if;
  return _book_slot(resolve_slot(p_slot), p_phone, p_patient_name, p_patient_age, p_patient_gender, p_relation, p_visit_type,
                    p_reason, p_email, 'voice_agent', p_call_id);
end $$;

create or replace function public.agent_find_appointments(p_phone text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ph text := normalize_phone(p_phone); res jsonb;
begin
  if ph is null then return err('invalid_phone', 'Ask for the 10-digit mobile number used for booking.'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'booking_code', a.booking_code, 'booking_code_spoken', spoken_code(a.booking_code),
           'patient_name', a.patient_name, 'doctor_name', d.full_name, 'department', dep.name,
           'date', a.appt_date, 'date_spoken', fmt_date(a.appt_date), 'time', fmt_time(a.start_time), 'status', a.status)
         order by a.appt_date, a.start_time), '[]'::jsonb)
  into res
  from appointments a join doctors d on d.id = a.doctor_id join departments dep on dep.code = a.department_code
  where a.phone = ph and a.status in ('booked', 'confirmed') and (a.appt_date + a.start_time) > now_ist() - interval '15 minutes';
  return jsonb_build_object('ok', true, 'appointments', res,
    'message', case when jsonb_array_length(res) = 0 then 'No upcoming appointments on this number. Check the number with the caller.'
                    else format('%s upcoming appointment(s). Confirm which one by patient name, doctor and date.', jsonb_array_length(res)) end);
end $$;

create or replace function public.agent_cancel_appointment(p_booking_code text, p_phone text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a appointments; d doctors;
begin
  perform set_config('kifi.actor', 'voice_agent', true);
  select * into a from appointments where booking_code = normalize_booking_code(p_booking_code) and phone = normalize_phone(p_phone) for update;
  if not found then
    return err('not_found', 'No appointment matches that booking code and mobile number. Use find_appointments with the mobile number instead.');
  end if;
  if a.status not in ('booked', 'confirmed') then
    return err('not_cancellable', format('This appointment is already %s and cannot be cancelled.', a.status));
  end if;
  update appointments set status = 'cancelled', cancel_reason = coalesce(left(p_reason, 200), 'Cancelled by caller') where id = a.id;
  select * into d from doctors where id = a.doctor_id;
  return jsonb_build_object('ok', true, 'booking_code', a.booking_code,
    'message', format('Cancelled the appointment for %s with %s on %s at %s. Offer to book a new time if they want.',
                      a.patient_name, d.full_name, fmt_date(a.appt_date), fmt_time(a.start_time)));
end $$;

create or replace function public.agent_reschedule_appointment(p_booking_code text, p_phone text, p_new_slot text, p_call_id text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a appointments; res jsonb;
begin
  perform set_config('kifi.actor', 'voice_agent', true);
  select * into a from appointments where booking_code = normalize_booking_code(p_booking_code) and phone = normalize_phone(p_phone) for update;
  if not found then
    return err('not_found', 'No appointment matches that booking code and mobile number. Use find_appointments with the mobile number instead.');
  end if;
  if a.status not in ('booked', 'confirmed') then
    return err('not_reschedulable', format('This appointment is already %s. Offer a new booking instead.', a.status));
  end if;
  if resolve_slot(p_new_slot) is null then
    return err('slot_not_found', 'That slot reference is not valid. Check availability again and use the slot_ref exactly as returned.');
  end if;
  res := _book_slot(resolve_slot(p_new_slot), a.phone, a.patient_name, a.patient_age, a.patient_gender, a.relation, a.visit_type,
                    a.reason, a.email, 'voice_agent', p_call_id, a.id, true);
  if (res ->> 'ok')::boolean then
    update appointments set status = 'rescheduled', cancel_reason = 'Rescheduled to ' || (res ->> 'booking_code') where id = a.id;
    res := jsonb_set(res, '{message}', to_jsonb('Rescheduled. The old booking ' || spoken_code(a.booking_code) || ' is cancelled. New details: ' || (res ->> 'message')));
  end if;
  return res;
end $$;

-- Used by the reminder agent: confirmed / declined / no_answer
create or replace function public.agent_record_reminder(p_booking_code text, p_phone text, p_response text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a appointments; r text := lower(coalesce(p_response, ''));
begin
  perform set_config('kifi.actor', 'voice_agent', true);
  if r not in ('confirmed', 'declined', 'no_answer') then
    return err('bad_response', 'response must be confirmed, declined or no_answer');
  end if;
  select * into a from appointments where booking_code = normalize_booking_code(p_booking_code) and phone = normalize_phone(p_phone) for update;
  if not found then return err('not_found', 'Appointment not found for this code and number.'); end if;
  if a.status not in ('booked', 'confirmed') then
    return err('not_active', format('This appointment is already %s.', a.status));
  end if;
  if r = 'confirmed' then
    update appointments set reminder_status = 'confirmed', status = 'confirmed' where id = a.id;
    return jsonb_build_object('ok', true, 'message', 'Marked as confirmed. Remind them to arrive 15 minutes early with the booking code.');
  elsif r = 'declined' then
    update appointments set reminder_status = 'declined', status = 'cancelled', cancel_reason = 'Declined on reminder call' where id = a.id;
    return jsonb_build_object('ok', true, 'message', 'Cancelled and the slot is released. Offer to book another time with check_availability.');
  else
    update appointments set reminder_status = 'no_answer' where id = a.id;
    return jsonb_build_object('ok', true, 'message', 'Recorded as no answer.');
  end if;
end $$;

-- =====================================================================
-- Staff functions (portal). Caller must be in staff_profiles.
-- =====================================================================
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_profiles where user_id = auth.uid())
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_profiles where user_id = auth.uid() and role = 'admin')
$$;

create or replace function public.staff_book_appointment(
  p_slot_id uuid, p_phone text, p_patient_name text, p_patient_age int default null, p_patient_gender text default null,
  p_relation text default 'self', p_visit_type text default 'new', p_reason text default null, p_email text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then return err('forbidden', 'Not a staff user'); end if;
  return _book_slot(p_slot_id, p_phone, p_patient_name, p_patient_age, p_patient_gender, p_relation, p_visit_type,
                    p_reason, p_email, 'reception', null, null, true);
end $$;

create or replace function public.staff_reschedule(p_appointment_id uuid, p_new_slot_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a appointments; res jsonb;
begin
  if not is_staff() then return err('forbidden', 'Not a staff user'); end if;
  select * into a from appointments where id = p_appointment_id for update;
  if not found or a.status not in ('booked', 'confirmed') then return err('not_reschedulable', 'Only booked or confirmed appointments can be moved.'); end if;
  res := _book_slot(p_new_slot_id, a.phone, a.patient_name, a.patient_age, a.patient_gender, a.relation, a.visit_type,
                    a.reason, a.email, 'reception', null, a.id, true);
  if (res ->> 'ok')::boolean then
    update appointments set status = 'rescheduled', cancel_reason = 'Rescheduled to ' || (res ->> 'booking_code') where id = a.id;
  end if;
  return res;
end $$;

-- Allowed status moves from the portal
create or replace function public.staff_set_status(p_appointment_id uuid, p_status text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a appointments; ok boolean;
begin
  if not is_staff() then return err('forbidden', 'Not a staff user'); end if;
  select * into a from appointments where id = p_appointment_id for update;
  if not found then return err('not_found', 'Appointment not found'); end if;
  ok := (a.status, p_status) in (
    ('booked','confirmed'), ('booked','arrived'), ('confirmed','arrived'), ('booked','cancelled'), ('confirmed','cancelled'),
    ('arrived','in_consultation'), ('arrived','completed'), ('in_consultation','completed'),
    ('booked','no_show'), ('confirmed','no_show'), ('no_show','arrived'), ('arrived','booked'));
  if not ok then return err('bad_transition', format('Cannot change %s to %s', a.status, p_status)); end if;
  update appointments set status = p_status,
         cancel_reason = case when p_status = 'cancelled' then coalesce(p_reason, 'Cancelled by reception') else cancel_reason end
  where id = a.id;
  return jsonb_build_object('ok', true, 'message', format('Status changed to %s', p_status));
end $$;

-- Walk-in patient without a pre-booked slot (joins the doctor's queue now)
create or replace function public.staff_add_walk_in(p_doctor_code text, p_phone text, p_patient_name text,
  p_patient_age int default null, p_patient_gender text default null, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare ph text := normalize_phone(p_phone); pat patients; doc doctors; appt appointments; g text;
begin
  if not is_staff() then return err('forbidden', 'Not a staff user'); end if;
  if ph is null then return err('invalid_phone', 'Enter a valid 10-digit mobile number'); end if;
  select * into doc from doctors where code = upper(p_doctor_code) and is_active;
  if not found then return err('doctor_not_found', 'Doctor not found'); end if;
  insert into patients (phone, full_name) values (ph, initcap(trim(p_patient_name)))
  on conflict (phone) do update set full_name = coalesce(patients.full_name, excluded.full_name)
  returning * into pat;
  g := case lower(left(coalesce(p_patient_gender, ''), 1)) when 'm' then 'M' when 'f' then 'F' when '' then null else 'O' end;
  insert into appointments (booking_code, patient_id, patient_name, patient_age, patient_gender, phone, doctor_id,
                            department_code, slot_id, appt_date, start_time, end_time, reason, status, source)
  values (new_booking_code(), pat.id, initcap(trim(p_patient_name)), p_patient_age, g, ph, doc.id, doc.department_code,
          null, today_ist(), now_ist()::time, (now_ist() + make_interval(mins => doc.slot_minutes))::time, p_reason, 'arrived', 'walk_in')
  returning * into appt;
  return jsonb_build_object('ok', true, 'booking_code', appt.booking_code, 'message', 'Walk-in added to the queue');
end $$;

create or replace function public.staff_clear_booking_pause(p_patient_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then return err('forbidden', 'Not a staff user'); end if;
  update patients set booking_paused = false, no_show_count = 0 where id = p_patient_id;
  return jsonb_build_object('ok', true, 'message', 'Phone booking re-enabled');
end $$;

-- =====================================================================
-- Views for the portal and the reminder campaign (respect the caller's RLS)
-- =====================================================================
create or replace view public.v_appointments with (security_invoker = true) as
select a.*, d.full_name as doctor_name, d.code as doctor_code, d.room, d.consultation_fee,
       dep.name as department_name, fmt_time(a.start_time) as time_label, fmt_date(a.appt_date) as date_label
from appointments a
join doctors d on d.id = a.doctor_id
join departments dep on dep.code = a.department_code;

-- Export tomorrow's list as CSV for the Rasen reminder campaign
create or replace view public.v_reminders_due with (security_invoker = true) as
select a.phone, a.patient_name, d.full_name as doctor_name, dep.name as department,
       fmt_date(a.appt_date) as appointment_day, fmt_time(a.start_time) as appointment_time,
       a.booking_code, spoken_code(a.booking_code) as booking_code_spoken
from appointments a
join doctors d on d.id = a.doctor_id
join departments dep on dep.code = a.department_code
where a.appt_date = today_ist() + 1 and a.status = 'booked' and a.reminder_status = 'pending'
order by a.start_time;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.hospital_settings  enable row level security;
alter table public.departments        enable row level security;
alter table public.doctors            enable row level security;
alter table public.doctor_schedules   enable row level security;
alter table public.doctor_leaves      enable row level security;
alter table public.hospital_holidays  enable row level security;
alter table public.symptom_map        enable row level security;
alter table public.slots              enable row level security;
alter table public.patients           enable row level security;
alter table public.appointments       enable row level security;
alter table public.appointment_events enable row level security;
alter table public.call_logs          enable row level security;
alter table public.staff_profiles     enable row level security;

do $$
declare t text;
begin
  -- reference tables: staff read, admin write
  foreach t in array array['hospital_settings','departments','doctors','doctor_schedules','doctor_leaves','hospital_holidays','symptom_map'] loop
    execute format('drop policy if exists staff_read on public.%I', t);
    execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())', t);
    execute format('drop policy if exists admin_write on public.%I', t);
    execute format('create policy admin_write on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
  -- operational tables: staff read + update
  foreach t in array array['slots','patients','appointments'] loop
    execute format('drop policy if exists staff_read on public.%I', t);
    execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())', t);
    execute format('drop policy if exists staff_update on public.%I', t);
    execute format('create policy staff_update on public.%I for update to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
  foreach t in array array['appointment_events','call_logs'] loop
    execute format('drop policy if exists staff_read on public.%I', t);
    execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())', t);
  end loop;
end $$;

drop policy if exists own_profile on public.staff_profiles;
create policy own_profile on public.staff_profiles for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists admin_manage on public.staff_profiles;
create policy admin_manage on public.staff_profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- Function permissions
-- =====================================================================
revoke execute on function
  public.generate_slots(int), public.mark_no_shows(), public.refresh_slot_blocks(), public.resolve_slot(text),
  public.agent_get_date_time(), public.agent_list_departments(), public.agent_find_doctors(text, text, text),
  public.agent_check_availability(text, text, text, text, text, int),
  public._book_slot(uuid, text, text, int, text, text, text, text, text, text, text, uuid, boolean),
  public.agent_book_appointment(text, text, text, int, text, text, text, text, text, text),
  public.agent_find_appointments(text), public.agent_cancel_appointment(text, text, text),
  public.agent_reschedule_appointment(text, text, text, text), public.agent_record_reminder(text, text, text)
from public, anon, authenticated;

grant execute on function
  public.generate_slots(int), public.mark_no_shows(),
  public.agent_get_date_time(), public.agent_list_departments(), public.agent_find_doctors(text, text, text),
  public.agent_check_availability(text, text, text, text, text, int),
  public.agent_book_appointment(text, text, text, int, text, text, text, text, text, text),
  public.agent_find_appointments(text), public.agent_cancel_appointment(text, text, text),
  public.agent_reschedule_appointment(text, text, text, text), public.agent_record_reminder(text, text, text)
to service_role;

revoke execute on function
  public.staff_book_appointment(uuid, text, text, int, text, text, text, text, text),
  public.staff_reschedule(uuid, uuid), public.staff_set_status(uuid, text, text),
  public.staff_add_walk_in(text, text, text, int, text, text), public.staff_clear_booking_pause(uuid)
from public, anon;
grant execute on function
  public.staff_book_appointment(uuid, text, text, int, text, text, text, text, text),
  public.staff_reschedule(uuid, uuid), public.staff_set_status(uuid, text, text),
  public.staff_add_walk_in(text, text, text, int, text, text), public.staff_clear_booking_pause(uuid)
to authenticated;
