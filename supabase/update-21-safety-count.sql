-- Update 21 (30 December 2026): the platform-wide count of Arena safety notes (Raad, 30 December).
-- One number for the whole platform, shown only on the admin board: no names, no user ids, nothing about what
-- was said, never per team, company or learner. Run once in Supabase > SQL editor. Safe to run again.
create table if not exists public.safety_note_count (
  id int primary key default 1 check (id = 1),
  n bigint not null default 0
);
insert into public.safety_note_count (id, n) values (1, 0) on conflict (id) do nothing;
alter table public.safety_note_count enable row level security;
-- No policies: only the server (service role) reads or changes it.

create or replace function public.bump_safety_note_count() returns void
language sql security definer set search_path = public as $$
  update public.safety_note_count set n = n + 1 where id = 1;
$$;
revoke all on function public.bump_safety_note_count() from public, anon, authenticated;
