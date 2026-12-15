-- =====================================================================
-- Visit Salone — account update (profile photo, settings, email sync)
-- HOW TO USE: Supabase dashboard > SQL Editor > New query > paste all of
-- this > Run. Run it AFTER schema.sql. Safe to run more than once.
-- NOTE: written carefully but NOT yet run against a live database by the
-- author of this file. If Supabase reports an error, send the message back.
-- =====================================================================

-- ---------- 1. New profile columns ----------
alter table public.profiles add column if not exists avatar_path   text;
alter table public.profiles add column if not exists notify_emails boolean not null default false;

-- The photo path must sit inside the owner's own folder, e.g. '<user id>/avatar-123.jpg'.
alter table public.profiles drop constraint if exists profiles_avatar_path_own;
alter table public.profiles add  constraint profiles_avatar_path_own
  check (avatar_path is null or (avatar_path like id::text || '/%' and char_length(avatar_path) <= 200));

-- Members may change only these columns, and only on their own row
-- (the profiles_update_own policy in schema.sql already limits rows to id = auth.uid()).
revoke update on public.profiles from authenticated, anon;
grant  update (full_name, avatar_path, notify_emails) on public.profiles to authenticated;

-- ---------- 2. Keep profiles.email in step when a member confirms a new email ----------
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ---------- 3. Profile photos: public bucket, each member writes only in their own folder ----------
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
-- Anyone can VIEW a photo through its public link (that is how the header shows it);
-- only the owner can upload, replace or delete files in their folder.

-- ---------- 4. "Delete my account" (members can only delete themselves) ----------
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();   -- profile and role rows cascade; bookings/enquiries keep their rows with user_id set to null
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
