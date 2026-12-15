-- =====================================================================
-- Visit Salone — Least-Privilege Grants & RLS Verification
-- Safe & idempotent: does NOT create duplicate tables or drop data.
-- Run this once in the Supabase Dashboard > SQL Editor > New query.
-- =====================================================================

-- Schema usage
grant usage on schema public to anon, authenticated;

-- Ensure Row Level Security is enabled on all existing tables
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.destinations      enable row level security;
alter table public.services          enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.bookings          enable row level security;

-- ---------- 1. Table & column privileges (least privilege) ----------
-- profiles: authenticated users can read own/admin and update only allowed profile columns
revoke all on public.profiles from anon, authenticated;
grant  select on public.profiles to authenticated;
grant  update (full_name, avatar_path, notify_emails) on public.profiles to authenticated;

-- user_roles: authenticated users can only read own role (or all if admin); no browser writes
revoke all on public.user_roles from anon, authenticated;
grant  select on public.user_roles to authenticated;

-- destinations & services: public read for published rows; admin-only writes via RLS
revoke all on public.destinations from anon, authenticated;
grant  select on public.destinations to anon, authenticated;
grant  insert, update, delete on public.destinations to authenticated;

revoke all on public.services from anon, authenticated;
grant  select on public.services to anon, authenticated;
grant  insert, update, delete on public.services to authenticated;

-- contact_enquiries: guests & members may insert; members read own, admins read/update all
-- Also remove the 10-character minimum message restriction so short messages of any length succeed
alter table public.contact_enquiries drop constraint if exists contact_enquiries_message_check;
alter table public.contact_enquiries add constraint contact_enquiries_message_check
  check (char_length(trim(message)) >= 1);

revoke all on public.contact_enquiries from anon, authenticated;
grant  insert on public.contact_enquiries to anon, authenticated;
grant  select, update on public.contact_enquiries to authenticated;

-- bookings: guests & members may insert; members read own, admins read/update all
revoke all on public.bookings from anon, authenticated;
grant  insert on public.bookings to anon, authenticated;
grant  select, update on public.bookings to authenticated;

-- ---------- 2. Row Level Security policies (idempotent) ----------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "roles_select_own_or_admin" on public.user_roles;
create policy "roles_select_own_or_admin" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "destinations_read_published" on public.destinations;
create policy "destinations_read_published" on public.destinations
  for select to anon, authenticated using (published or public.is_admin());

drop policy if exists "destinations_admin_write" on public.destinations;
create policy "destinations_admin_write" on public.destinations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "services_read_published" on public.services;
create policy "services_read_published" on public.services
  for select to anon, authenticated using (published or public.is_admin());

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "enquiries_insert" on public.contact_enquiries;
create policy "enquiries_insert" on public.contact_enquiries
  for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));

drop policy if exists "enquiries_select_own_or_admin" on public.contact_enquiries;
create policy "enquiries_select_own_or_admin" on public.contact_enquiries
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "enquiries_admin_update" on public.contact_enquiries;
create policy "enquiries_admin_update" on public.contact_enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bookings_insert" on public.bookings;
create policy "bookings_insert" on public.bookings
  for insert to anon, authenticated
  with check (status = 'pending' and (user_id is null or user_id = auth.uid()));

drop policy if exists "bookings_select_own_or_admin" on public.bookings;
create policy "bookings_select_own_or_admin" on public.bookings
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "bookings_admin_update" on public.bookings;
create policy "bookings_admin_update" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- 3. Functions & Storage (avatars bucket) ----------
grant execute on function public.is_admin() to anon, authenticated;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "avatars_select_own" on storage.objects;
drop policy if exists "avatars_insert_own" on storage.objects;
drop policy if exists "avatars_update_own" on storage.objects;
drop policy if exists "avatars_delete_own" on storage.objects;

create policy "avatars_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using      (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
