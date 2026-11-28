-- Kifi Hospital — tighten direct table access (recommended before a real hospital). Safe to run more than once.
-- Run in Supabase: SQL Editor -> paste -> Run.
--
-- Row Level Security already limits WHO can read/change rows. This file limits WHICH COLUMNS signed-in staff can change
-- directly through the API. The portal only ever writes:
--   appointments.notes            (staff notes)
--   slots.status, blocked_reason  (manual block / unblock on Doctor schedule)
-- Every other change (booking, status, reschedule, cancel, walk-in, clearing a booking pause) goes through the checked
-- staff_* functions, which run with owner rights and are not affected by these grants. Admin tables (doctors, departments,
-- schedules, leaves, holidays, settings, staff) keep full admin write access via RLS.
-- The voice agent's Edge Functions use the service role and are not affected.

-- Not signed in: no direct table access at all (login itself doesn't use tables).
revoke all on all tables in schema public from anon;

-- Appointments: staff may only edit notes directly.
revoke insert, update, delete on public.appointments from authenticated;
grant update (notes) on public.appointments to authenticated;

-- Slots: staff may only block/unblock.
revoke insert, update, delete on public.slots from authenticated;
grant update (status, blocked_reason) on public.slots to authenticated;

-- Patients, history and call logs: read-only for staff (changes go through functions / webhooks).
revoke insert, update, delete on public.patients, public.appointment_events, public.call_logs from authenticated;

-- Check: what signed-in staff can change directly on these tables
select table_name, privilege_type, string_agg(column_name, ', ' order by column_name) as columns
from information_schema.column_privileges
where grantee = 'authenticated' and table_schema = 'public'
  and table_name in ('appointments', 'slots', 'patients') and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
group by 1, 2 order by 1, 2;
