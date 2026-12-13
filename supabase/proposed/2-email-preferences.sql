-- NOT APPLIED. Run by hand in Supabase -> SQL Editor, when approved.
--
-- Adds two new tables and changes nothing that exists: no existing row,
-- column or policy is touched, so the live site is unaffected.

begin;

-- Early reminders start OFF for everyone; nobody is opted in.
-- It is a new table, not a column on profile_settings, because a new row
-- there would switch normal reminders on (notifications_enabled defaults
-- to true).
create table public.email_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  early_reminders boolean not null default false,
  announcements boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.email_preferences enable row level security;

create policy "Read own email preferences" on public.email_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own email preferences" on public.email_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own email preferences" on public.email_preferences
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on table public.email_preferences from anon;
grant select, insert, update on table public.email_preferences to authenticated;
grant all on table public.email_preferences to service_role;

-- Who has been sent which announcement, so nobody ever gets one twice.
-- Row security with no policies: only the server's own key can use it.
create table public.email_sends (
  campaign text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('sending', 'sent', 'failed')),
  resend_id text,
  error text,
  updated_at timestamptz not null default now(),
  primary key (campaign, user_id)
);

alter table public.email_sends enable row level security;
revoke all on table public.email_sends from anon, authenticated;
grant all on table public.email_sends to service_role;

commit;

-- Undo: drop table public.email_sends; drop table public.email_preferences;
