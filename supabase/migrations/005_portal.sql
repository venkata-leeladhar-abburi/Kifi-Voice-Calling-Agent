-- Kifi Hospital — staff portal additions (PORTAL_SPEC section 6). Safe to run more than once.
-- Run in Supabase: SQL Editor -> paste -> Run.

-- 1. Live updates: the Today board listens for new/changed appointments and new calls.
--    Realtime respects Row Level Security, so only signed-in staff receive these changes.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'appointments') then
    alter publication supabase_realtime add table public.appointments;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_logs') then
    alter publication supabase_realtime add table public.call_logs;
  end if;
end $$;

-- 2. Reports in one call (respects RLS because it is security invoker). Used by the Reports page (Phase 6).
create or replace function public.report_summary(p_from date, p_to date)
returns jsonb language sql stable security invoker set search_path = public as $$
  with a as (select * from appointments where appt_date between p_from and p_to),
       c as (select * from call_logs where (started_at at time zone 'Asia/Kolkata')::date between p_from and p_to)
  select jsonb_build_object(
    'total',        (select count(*) from a where status <> 'rescheduled'),
    'by_ai',        (select count(*) from a where source = 'voice_agent' and status <> 'rescheduled'),
    'completed',    (select count(*) from a where status = 'completed'),
    'no_shows',     (select count(*) from a where status = 'no_show'),
    'cancelled',    (select count(*) from a where status = 'cancelled'),
    'calls',        (select count(*) from c),
    'avg_call_sec', (select coalesce(round(avg(duration_seconds)), 0) from c),
    'emergencies',  (select count(*) from c where outcome = 'emergency'),
    'per_day',      (select coalesce(jsonb_agg(x order by x.day), '[]') from (
                       select appt_date as day,
                              count(*) filter (where source = 'voice_agent') as ai,
                              count(*) filter (where source = 'reception' or source = 'portal') as reception,
                              count(*) filter (where source = 'walk_in') as walk_in
                       from a where status <> 'rescheduled' group by appt_date) x),
    'by_department',(select coalesce(jsonb_agg(x order by x.total desc), '[]') from (
                       select d.name as department, count(*) as total,
                              count(*) filter (where a.status = 'no_show') as no_shows
                       from a join departments d on d.code = a.department_code
                       where a.status <> 'rescheduled' group by d.name) x),
    'by_hour',      (select coalesce(jsonb_agg(x order by x.hour), '[]') from (
                       select extract(hour from start_time)::int as hour, count(*) as total
                       from a where status <> 'rescheduled' group by 1) x),
    'calls_by_outcome', (select coalesce(jsonb_agg(x), '[]') from (
                       select coalesce(outcome, 'unknown') as outcome, count(*) as total from c group by 1) x)
  )
$$;
revoke execute on function public.report_summary(date, date) from public, anon;
grant execute on function public.report_summary(date, date) to authenticated;

-- 3. Make the API see the new function right away
notify pgrst, 'reload schema';

-- 4. Check: should list appointments and call_logs
select tablename from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' order by 1;
