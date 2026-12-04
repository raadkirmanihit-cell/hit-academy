-- H.I.T. Academy update 15: quiz results checked by the server, and certificates anyone can verify.
-- Run once in Supabase (SQL Editor -> New query -> paste -> Run). Safe to re-run.
--
-- quiz_results: each module's graded quiz, marked by the server (not by the browser), so a pass
-- can't be faked. certificates: one per student, issued by the server only when every module's quiz
-- is passed on the server, every Arena level is cleared and every module is owned. Anyone with a
-- certificate's ID can check it at /#/verify/<ID> (name, course and date only).
-- Server only (row security on, no policies); deleted with the account.
create table if not exists public.quiz_results (
  user_id uuid not null references auth.users on delete cascade,
  module_id text not null,
  attempts integer not null default 0,
  best numeric not null default 0,       -- best score, 0 to 1
  passed boolean not null default false,
  passed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id)
);
alter table public.quiz_results enable row level security;

create table if not exists public.certificates (
  id text primary key,                     -- e.g. HIT-7K2M9QX4, printed on the certificate
  user_id uuid not null unique references auth.users on delete cascade,
  name text not null,                      -- the name printed on the certificate
  course text not null,
  issued_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz                   -- set by hand in Supabase if a certificate must be withdrawn
);
alter table public.certificates enable row level security;
