-- Email-only login (chosen 2026-12-19). Run in Supabase SQL Editor.
-- WARNING: with this, the plan data is readable and editable by ANYONE who has the
-- site's public key (it's in the website code). The email box on the site is a
-- convenience, not security. To undo, re-run schema.sql without this section.

-- Check an email against the team list without exposing the list.
create or replace function public.check_member(p_email text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.allowed_members where email = lower(trim(p_email)));
$$;
grant execute on function public.check_member(text) to anon, authenticated;

-- The team list stays private (no table access for visitors).
revoke all on public.allowed_members from anon;
drop policy if exists members_read_members on public.allowed_members;

-- Open the plan data to the site's public key.
drop policy if exists members_all_sections  on public.sections;
drop policy if exists members_all_decisions on public.decisions;
drop policy if exists members_all_comments  on public.comments;
drop policy if exists open_sections  on public.sections;
drop policy if exists open_decisions on public.decisions;
drop policy if exists open_comments  on public.comments;
create policy open_sections  on public.sections  for all using (true) with check (true);
create policy open_decisions on public.decisions for all using (true) with check (true);
create policy open_comments  on public.comments  for all using (true) with check (true);

grant usage on schema public to anon;
grant select, insert, update, delete on public.sections, public.decisions, public.comments to anon;
