-- Scheduled jobs. In Supabase first enable the pg_cron extension:
-- Dashboard -> Database -> Extensions -> search "pg_cron" -> Enable. Then run this file.
-- pg_cron uses UTC. 18:30 UTC = 00:00 IST.

create extension if not exists pg_cron;

-- Every night at midnight IST: create slots for the next 14 days (also re-applies leaves and holidays)
select cron.schedule('kifi-generate-slots', '30 18 * * *', $$select public.generate_slots(14)$$);

-- Every 10 minutes: mark appointments as no-show once the 15-minute grace period has passed
select cron.schedule('kifi-mark-no-shows', '*/10 * * * *', $$select public.mark_no_shows()$$);

-- To check:   select * from cron.job;
-- To remove:  select cron.unschedule('kifi-mark-no-shows');
