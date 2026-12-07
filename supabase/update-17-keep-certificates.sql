-- H.I.T. Academy update 17: certificates stay valid after a student deletes their account.
-- Run once in Supabase (SQL Editor -> New query -> paste -> Run). Safe to re-run.
--
-- Before: deleting an account also deleted its certificate, so the public check said "No certificate found".
-- After: the certificate row (ID, name, course, date) is kept and only unlinked from the deleted account,
-- so the holder or an employer can still check it at /#/verify/<ID>. To withdraw one, set revoked_at by hand.
alter table public.certificates alter column user_id drop not null;
alter table public.certificates drop constraint if exists certificates_user_id_fkey;
alter table public.certificates
  add constraint certificates_user_id_fkey foreign key (user_id) references auth.users on delete set null;
