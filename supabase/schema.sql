-- =====================================================================
-- Visit Salone — Supabase / PostgreSQL schema  (Stage 7)
-- HOW TO USE: Supabase dashboard > SQL Editor > New query > paste all of
-- this > Run. Safe to run once on a fresh project.
-- NOTE: written carefully but NOT yet run against a live database by the
-- author of this file. If Supabase reports an error, send the message back.
-- =====================================================================

-- ---------- 1. Profiles (one row per registered user) ----------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null default '' check (char_length(full_name) <= 120),
  email      text,
  created_at timestamptz not null default now()
);

-- ---------- 2. Roles (admin access is granted ONLY from the SQL editor) ----------
create table public.user_roles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Is the current user an admin? SECURITY DEFINER so policies can call it safely.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'
  );
$$;

-- Create a profile + default 'user' role automatically on sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), new.email);
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 3. Content tables (managed by admins in Stage 8) ----------
create table public.destinations (
  id          text primary key,                 -- slug, e.g. 'tiwai-island'
  name        text not null,
  region      text,
  categories  text[] not null default '{}',
  summary     text,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.services (
  id          text primary key,                 -- e.g. 'guided-tours'
  title       text not null,
  summary     text,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- 4. Contact enquiries ----------
create table public.contact_enquiries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,   -- null = guest
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and char_length(email) <= 254),
  subject     text not null check (char_length(subject) between 3 and 200),
  message     text not null check (char_length(trim(message)) >= 1),
  status      text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at  timestamptz not null default now()
);

-- ---------- 5. Tour booking requests ----------
create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,   -- null = guest
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and char_length(email) <= 254),
  destination text not null check (char_length(destination) between 2 and 120),
  travel_date date not null,
  visitors    integer not null check (visitors between 1 and 50),
  notes       text check (char_length(notes) <= 2000),
  status      text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at  timestamptz not null default now()
);

create index bookings_user_idx on public.bookings (user_id, created_at desc);
create index enquiries_user_idx on public.contact_enquiries (user_id, created_at desc);

-- ---------- 6. Row Level Security ----------
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.destinations      enable row level security;
alter table public.services          enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.bookings          enable row level security;

-- profiles: see/edit your own; admins can read all. Only full_name is editable here;
-- account-update.sql also allows avatar_path and notify_emails.
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant  update (full_name) on public.profiles to authenticated;

-- user_roles: you can read your own role. NO insert/update/delete policies =
-- nobody can grant themselves admin from the website.
create policy "roles_select_own_or_admin" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- destinations / services: everyone reads published rows; only admins write.
create policy "destinations_read_published" on public.destinations
  for select to anon, authenticated using (published or public.is_admin());
create policy "destinations_admin_write" on public.destinations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "services_read_published" on public.services
  for select to anon, authenticated using (published or public.is_admin());
create policy "services_admin_write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- contact_enquiries: guests and members may submit (status forced to 'new',
-- user_id must be null or yourself). Read own; admins read/update all.
create policy "enquiries_insert" on public.contact_enquiries
  for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));
create policy "enquiries_select_own_or_admin" on public.contact_enquiries
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "enquiries_admin_update" on public.contact_enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- bookings: same pattern; status forced to 'pending' on insert.
create policy "bookings_insert" on public.bookings
  for insert to anon, authenticated
  with check (status = 'pending' and (user_id is null or user_id = auth.uid()));
create policy "bookings_select_own_or_admin" on public.bookings
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "bookings_admin_update" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- 6b. Account features (profile photo, settings, email sync, delete account) ----------
-- Everything the account menu and My Account page need lives in account-update.sql.
-- If you are setting up a NEW project, run that file right after this one.
-- If you already ran this file earlier, just run account-update.sql once.

-- ---------- 7. Make YOUR account an admin (run manually, once) ----------
-- 1) Register normally on the website with your admin email and verify it.
-- 2) Then run this in the SQL editor, with your real email:
--
--   update public.user_roles set role = 'admin'
--   where user_id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL_HERE');
