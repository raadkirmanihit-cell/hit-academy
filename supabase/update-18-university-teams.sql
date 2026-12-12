-- H.I.T. Academy update 18: university seat packs.
--
-- A university team works like a company team (seats, invites, a manager page with progress only), but
-- its students get the standard course (the same examples as HIT Academy for individuals), not the
-- workplace examples of the company edition. The lecturer or careers office is the manager.
--
-- Run once in Supabase: SQL Editor, New query, paste all of this, Run. Safe to run again.
-- Every team that already exists stays a company team ('business').

alter table public.teams add column if not exists kind text not null default 'business';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'teams_kind_check') then
    alter table public.teams add constraint teams_kind_check check (kind in ('business', 'university'));
  end if;
end $$;

notify pgrst, 'reload schema';
