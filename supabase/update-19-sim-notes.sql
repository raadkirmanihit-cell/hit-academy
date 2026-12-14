-- H.I.T. Academy update 19: anonymous notes on how well the Arena role-plays work.
-- Run once in Supabase (SQL Editor -> New query -> paste -> Run). Safe to re-run.
--
-- After a role-play has its feedback report, the AI writes a short, anonymous note on the SIMULATION
-- (did the character feel real, did it keep its rules, did the marking look fair). Only that note is
-- stored here: no learner id, no role-play id, no chat text, none of the learner's words.
-- Only the server (service role) can write or read it; Raad sees the notes in the control board.

create table if not exists public.sim_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null default 'arena' check (source in ('arena', 'rehearse')),
  version text,                -- which version of the character rules and marking (SIM_VERSION)
  scenario_id text,            -- which Arena scenario (not personal)
  level text,
  learner_turns int,
  outcome text,                -- e.g. 'deal agreed', 'stopped early'
  realism int check (realism between 1 and 5),
  difficulty text,             -- 'too easy', 'about right', 'too hard'
  stalled_at int,              -- learner reply after which the conversation stopped moving
  issues jsonb not null default '[]'::jsonb,      -- [{ area, note }], general words only
  went_well jsonb not null default '[]'::jsonb,
  scoring text,                -- 'fair', 'too harsh', 'too generous', 'mixed', 'unsure'
  skills_off jsonb not null default '[]'::jsonb,  -- [{ skill, direction }]
  lesson text
);
create index if not exists sim_notes_created on public.sim_notes (created_at desc);
alter table public.sim_notes enable row level security;
-- No policies on purpose: students can't read or write this table; the server uses the service role.
