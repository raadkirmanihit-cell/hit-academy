-- H.I.T. Academy update 16: company teams (the company edition).
-- Run once in Supabase (SQL Editor -> New query -> paste -> Run). Safe to re-run.
--
-- teams: one row per company. Seats come from team purchases (purchases.seats) plus any seats
-- Raad adds by hand on the admin board (extra_seats, e.g. for a company that pays by invoice).
-- team_members: one row per seat in use: an invited email, or a colleague who has joined.
-- A team member gets the complete course in the company edition. The team manager sees who joined
-- and their progress only, never HIT Mentor or Arena chats.
-- Server only (row security on, no policies): the app reads and writes these through /api/content?team=1.
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  manager_id uuid references auth.users on delete set null,
  invite_code text not null unique,
  extra_seats integer not null default 0,
  note text,
  created_at timestamptz not null default now()
);
alter table public.teams enable row level security;

create table if not exists public.team_members (
  id bigint generated always as identity primary key,
  team_id uuid not null references public.teams on delete cascade,
  email text not null,
  user_id uuid references auth.users on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'joined', 'left')), -- left: access ended, the seat stays used (no reuse)
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  unique (team_id, email)
);
create index if not exists team_members_user_idx on public.team_members (user_id);
create index if not exists team_members_email_idx on public.team_members (email);
-- A person belongs to one company team at a time.
create unique index if not exists team_members_one_team on public.team_members (user_id) where status = 'joined';
alter table public.team_members enable row level security;

-- Team purchases are recorded with the other payments, with the team and the number of seats.
alter table public.purchases add column if not exists team_id uuid references public.teams on delete set null;
alter table public.purchases add column if not exists seats integer;
