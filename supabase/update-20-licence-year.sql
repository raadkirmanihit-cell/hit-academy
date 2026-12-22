-- Update 20: one-year licence for company and university seats (Raad, 22 December 2026).
-- Seats give access for one year; the organisation can then renew for another year.
-- Safe to run more than once. Run it in Supabase: SQL Editor, paste, Run.

-- Each paid seat pack covers valid_from to valid_until. Packs without them cover one year from payment.
alter table public.purchases add column if not exists valid_from timestamptz;
alter table public.purchases add column if not exists valid_until timestamptz;

-- Seats added by hand (invoice or purchase order) run from extra_from to extra_until.
-- Without them: one year from when the team was made.
alter table public.teams add column if not exists extra_from timestamptz;
alter table public.teams add column if not exists extra_until timestamptz;

-- When someone left, so they stop using a seat once a new licence year starts.
alter table public.team_members add column if not exists left_at timestamptz;

-- Seat swaps only at renewal: a member whose seat is not carried into the new year keeps access until
-- this date (the end of the current year), then the seat is free for someone new.
alter table public.team_members add column if not exists access_until timestamptz;
