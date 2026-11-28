-- Smoke test for the booking engine. Run AFTER 001-003 in the Supabase SQL editor (or psql).
-- Everything runs inside a transaction and is rolled back, so it leaves no data behind.
-- Each check raises an error if something is wrong; "ALL CHECKS PASSED" at the end means the backend works.

begin;

do $$
declare
  r jsonb; slot uuid; slot2 uuid; ref1 text; ref2 text; code text; code2 text; n int; t date := public.today_ist();
begin
  -- dates
  assert public.resolve_date('tomorrow') = t + 1, 'resolve tomorrow';
  assert public.resolve_date('next monday') > t, 'resolve next monday';
  assert public.resolve_date('2026-13-40') is null, 'bad date is null';
  assert public.normalize_phone('098765 43210') = '+919876543210', 'phone normalise';
  assert public.normalize_phone('12345') is null, 'bad phone';

  -- availability
  r := public.agent_check_availability('ORT', null, 'tomorrow', 'any');
  assert (r->>'ok')::boolean, 'availability ok: ' || r::text;
  assert jsonb_array_length(r->'options') > 0, 'has options: ' || r::text;
  ref1 := r->'options'->0->>'slot_ref'; ref2 := r->'options'->1->>'slot_ref';
  slot  := public.resolve_slot(ref1);
  slot2 := public.resolve_slot(ref2);
  assert slot is not null and slot2 is not null, 'slot refs resolve';

  -- book
  r := public.agent_book_appointment(ref1, '98765 43210', 'ravi kumar', 34, 'male', 'self', 'new', 'knee pain');
  assert (r->>'ok')::boolean, 'book ok: ' || r::text;
  code := r->>'booking_code';
  assert (r->>'registration_fee')::int = 100, 'new patient pays registration';
  assert (select status from public.slots where id = slot) = 'booked', 'slot marked booked';

  -- same slot again -> taken
  r := public.agent_book_appointment(ref1, '9123456780', 'Asha', 30);
  assert r->>'error' = 'slot_taken', 'double booking blocked: ' || r::text;

  -- same patient, same doctor, same day -> duplicate
  if slot2 is not null and (select doctor_id from public.slots where id = slot2) = (select doctor_id from public.slots where id = slot)
     and (select slot_date from public.slots where id = slot2) = (select slot_date from public.slots where id = slot) then
    r := public.agent_book_appointment(ref2, '9876543210', 'Ravi Kumar', 34);
    assert r->>'error' = 'duplicate', 'duplicate blocked: ' || r::text;
  end if;

  -- invalid phone
  r := public.agent_book_appointment(ref2, '12345', 'Test', 30);
  assert r->>'error' = 'invalid_phone', 'invalid phone rejected';

  -- find
  r := public.agent_find_appointments('+91 98765 43210');
  assert jsonb_array_length(r->'appointments') = 1, 'find 1 appointment: ' || r::text;

  -- reschedule to another department slot (Dental, day after tomorrow)
  r := public.agent_check_availability('DEN', null, 'day_after_tomorrow', 'any');
  r := public.agent_reschedule_appointment(lower(code), '9876543210', r->'options'->0->>'slot_ref');
  assert (r->>'ok')::boolean, 'reschedule ok: ' || r::text;
  code2 := r->>'booking_code';
  assert (select status from public.slots where id = slot) = 'open', 'old slot released';
  assert (select status from public.appointments where booking_code = code) = 'rescheduled', 'old marked rescheduled';
  assert (select registration_fee from (select (r->>'registration_fee')::int as registration_fee) x) = 100, 'still new patient';

  -- reminder confirm, then cancel with spoken-style code
  r := public.agent_record_reminder(code2, '9876543210', 'confirmed');
  assert (select status from public.appointments where booking_code = code2) = 'confirmed', 'reminder confirmed';
  r := public.agent_cancel_appointment(public.spoken_code(code2), '9876543210', 'travel');
  assert (r->>'ok')::boolean, 'cancel ok: ' || r::text;
  assert (select s.status from public.slots s join public.appointments a on a.slot_id = s.id where a.booking_code = code2) = 'open', 'slot reopened';

  -- wrong phone cannot cancel someone else's booking
  r := public.agent_book_appointment(ref1, '9876543210', 'Ravi Kumar', 34);
  code := r->>'booking_code';
  r := public.agent_cancel_appointment(code, '9000000000');
  assert r->>'error' = 'not_found', 'privacy check';

  -- leave blocks open slots, removing it reopens them
  insert into public.doctor_leaves (doctor_id, start_date, end_date, reason)
  select doctor_id, slot_date, slot_date, 'test' from public.slots where id = slot2;
  assert (select status from public.slots where id = slot2) = 'blocked', 'leave blocks slot';
  delete from public.doctor_leaves where reason = 'test';
  assert (select status from public.slots where id = slot2) = 'open', 'leave removal reopens slot';

  -- no-show after grace period: put the booking in the past
  update public.slots set slot_date = t - 1 where id = slot;
  update public.appointments set appt_date = t - 1 where booking_code = code;
  n := public.mark_no_shows();
  assert n >= 1, 'no-show marked';
  assert (select no_show_count from public.patients where phone = '+919876543210') = 1, 'no-show counted';

  -- three no-shows pause phone booking
  update public.patients set no_show_count = 2, booking_paused = false where phone = '+919876543210';
  r := public.agent_book_appointment(ref2, '9876543210', 'Ravi Kumar', 34);
  update public.slots set slot_date = t - 1 where id = slot2;
  update public.appointments set appt_date = t - 1 where booking_code = r->>'booking_code';
  perform public.mark_no_shows();
  assert (select booking_paused from public.patients where phone = '+919876543210'), 'booking paused after 3';
  r := public.agent_check_availability('GEN', null, 'tomorrow');
  r := public.agent_book_appointment(r->'options'->0->>'slot_ref', '9876543210', 'Ravi Kumar', 34);
  assert r->>'error' = 'booking_paused', 'paused number cannot book: ' || r::text;

  -- doctor search and departments
  r := public.agent_find_doctors(null, 'Dr. Padmaja');
  assert jsonb_array_length(r->'doctors') = 1, 'find doctor by name';
  r := public.agent_list_departments();
  assert jsonb_array_length(r->'departments') = 20, '20 departments';

  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
