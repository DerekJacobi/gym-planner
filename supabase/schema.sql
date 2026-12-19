-- Gym Planner database. Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to re-run.

-- 1. Who may use the site. Add every team member's email here (lowercase).
create table if not exists public.allowed_members (
  email text primary key,
  name  text,
  role  text default 'partner'
);

-- Team members are added by supabase/team.sql (kept out of git so emails
-- aren't published). Run it right after this file, or add rows in Table Editor.
-- insert into public.allowed_members (email, name, role) values ('you@example.com', 'You', 'owner');

-- True when the signed-in user's email is on the list.
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.allowed_members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 2. One JSON document per module (floorplan, permits, membership, ...).
create table if not exists public.sections (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- 3. Decision log, one row per decision.
create table if not exists public.decisions (
  id         uuid primary key default gen_random_uuid(),
  section    text not null,
  title      text not null,
  status     text not null default 'open' check (status in ('open','leaning','decided')),
  choice     text default '',
  owner      text default '',
  due_date   date,
  notes      text default '',
  updated_at timestamptz not null default now()
);

-- 4. Discussion on each decision.
create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  decision_id uuid not null references public.decisions(id) on delete cascade,
  author      text not null,
  body        text not null,
  created_at  timestamptz not null default now()
);

-- Row-level security: only listed members can read or write anything.
alter table public.allowed_members enable row level security;
alter table public.sections        enable row level security;
alter table public.decisions       enable row level security;
alter table public.comments        enable row level security;

drop policy if exists members_read_members on public.allowed_members;
create policy members_read_members on public.allowed_members
  for select using (public.is_member());

drop policy if exists members_all_sections on public.sections;
create policy members_all_sections on public.sections
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists members_all_decisions on public.decisions;
create policy members_all_decisions on public.decisions
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists members_all_comments on public.comments;
create policy members_all_comments on public.comments
  for all using (public.is_member()) with check (public.is_member());

-- Live updates between partners.
do $$
begin
  begin alter publication supabase_realtime add table public.sections;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.decisions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.comments;  exception when duplicate_object then null; end;
end $$;

-- Table permissions for signed-in users (row-level security above still limits
-- them to allowed_members). Newer Supabase projects don't grant these by default.
-- Visitors who aren't signed in (anon) get nothing.
grant usage on schema public to authenticated;
grant select on public.allowed_members to authenticated;
grant select, insert, update, delete on public.sections, public.decisions, public.comments to authenticated;
grant execute on function public.is_member() to authenticated;

-- Email-only login: see supabase/email-only-login.sql (run it after this file).
