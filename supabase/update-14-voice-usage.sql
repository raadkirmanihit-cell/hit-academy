-- H.I.T. Academy update 14: daily voice limit (natural voices and speech-to-text).
-- Run once in Supabase (SQL Editor -> New query -> paste -> Run). Safe to re-run.
--
-- The natural voices and the accurate speech-to-text are paid per minute to OpenAI. This counts the
-- seconds of voice each account uses per day, so one account can't run up a large bill (the daily
-- limit is VOICE_DAILY_MINUTES on the server, 120 by default). Only numbers are stored: no audio,
-- no text. Server only (row security on, no policies); deleted with the account.
create table if not exists public.voice_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  seconds integer not null default 0,
  primary key (user_id, day)
);
alter table public.voice_usage enable row level security;

-- Adds p_secs seconds to today's count and returns today's total.
create or replace function public.bump_voice_usage(p_user uuid, p_secs integer) returns integer
language sql security definer set search_path = '' as $$
  insert into public.voice_usage (user_id, day, seconds) values (p_user, current_date, greatest(p_secs, 0))
  on conflict (user_id, day) do update set seconds = public.voice_usage.seconds + greatest(p_secs, 0)
  returning seconds;
$$;
revoke execute on function public.bump_voice_usage(uuid, integer) from public, anon, authenticated;
