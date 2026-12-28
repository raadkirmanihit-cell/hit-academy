-- Same as hit-website supabase/06-challenge.sql: run ONE of them, once.
-- Scholarship challenge (Raad, 27-28 December 2026). Run once in the Supabase SQL editor (the academy's
-- project, which the main website shares). The main website creates a row when someone asks for their
-- challenge link; the academy runs the role-play and writes the score and scholarship (api/_challenge.js).
-- Only the server (service role) reads or writes it: no policies, so the browser can't.
create table if not exists public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),   -- the personal link
  first_name text,
  email text not null,
  email_hash text not null,                                -- one challenge per email address
  ip_hash text,                                            -- short one-way code, against mass sign-ups
  tips_requested boolean not null default false,
  opened_at timestamptz,
  started_at timestamptz,
  turns jsonb not null default '[]'::jsonb,                -- the role-play
  voice_secs integer not null default 0,
  scoring boolean not null default false,
  scored_at timestamptz,
  overall integer,                                         -- score out of 100
  scholarship integer,                                     -- per cent off the complete course (half the score)
  report jsonb,
  expires_at timestamptz,
  used_at timestamptz,
  used_by uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists challenge_entries_email_hash on public.challenge_entries (email_hash);
create index if not exists challenge_entries_ip on public.challenge_entries (ip_hash, created_at);
alter table public.challenge_entries enable row level security;
