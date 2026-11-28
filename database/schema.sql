create table if not exists public.schemes (
  id                   text primary key,
  name                 text not null,
  description          text not null,
  category             text not null,
  level                text not null check (level in ('Central', 'State')),
  state                text,
  eligibility          jsonb not null default '[]'::jsonb,
  benefits             jsonb not null default '[]'::jsonb,
  documents            jsonb not null default '[]'::jsonb,
  how_to_apply         jsonb not null default '[]'::jsonb,
  official_url         text not null,
  source               text not null,
  last_verified        date,
  verification_status  text not null default 'unverified',
  keywords             jsonb not null default '[]'::jsonb,
  rules                jsonb not null default '[]'::jsonb,
  manual_checks        jsonb not null default '[]'::jsonb,
  updated_at           timestamptz not null default now()
);

alter table public.schemes enable row level security;
drop policy if exists "Anyone can read schemes" on public.schemes;
create policy "Anyone can read schemes" on public.schemes
  for select to anon, authenticated using (true);
-- No insert/update/delete policies: only the service role (used by scripts/seed_supabase.py) can modify schemes.

-- ============ 2. User profiles ============
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text,
  age                 integer check (age is null or (age >= 0 and age <= 120)),
  gender              text check (gender is null or gender in ('male', 'female', 'other')),
  state               text,
  occupation          text check (occupation is null or occupation in
                        ('student','farmer','worker','self_employed','homemaker','unemployed','retired','other')),
  annual_income       bigint check (annual_income is null or annual_income >= 0),
  owns_land           boolean,
  preferred_language  text not null default 'en' check (preferred_language in ('en', 'ta')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Users insert own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
-- No delete policy: profiles are removed automatically when the auth user is deleted.

-- Create an empty profile row automatically when someone registers.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ 3. Saved schemes ============
create table if not exists public.saved_schemes (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scheme_id   text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, scheme_id)
);

alter table public.saved_schemes enable row level security;
drop policy if exists "Users read own saved" on public.saved_schemes;
drop policy if exists "Users insert own saved" on public.saved_schemes;
drop policy if exists "Users delete own saved" on public.saved_schemes;
create policy "Users read own saved" on public.saved_schemes
  for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own saved" on public.saved_schemes
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete own saved" on public.saved_schemes
  for delete to authenticated using (auth.uid() = user_id);

-- ============ 4. Application tracking (user-entered statuses) ============
create table if not exists public.application_tracking (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scheme_id   text not null,
  status      text not null default 'planning' check (status in
                ('planning','preparing','submitted','review','approved','rejected')),
  notes       text check (notes is null or char_length(notes) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, scheme_id)
);

alter table public.application_tracking enable row level security;
drop policy if exists "Users read own tracking" on public.application_tracking;
drop policy if exists "Users insert own tracking" on public.application_tracking;
drop policy if exists "Users update own tracking" on public.application_tracking;
drop policy if exists "Users delete own tracking" on public.application_tracking;
create policy "Users read own tracking" on public.application_tracking
  for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own tracking" on public.application_tracking
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own tracking" on public.application_tracking
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own tracking" on public.application_tracking
  for delete to authenticated using (auth.uid() = user_id);

-- Keep updated_at fresh.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles on public.profiles;
create trigger touch_profiles before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists touch_tracking on public.application_tracking;
create trigger touch_tracking before update on public.application_tracking
  for each row execute function public.touch_updated_at();

-- ============ 5. Privileges ============
revoke all on public.saved_schemes, public.application_tracking, public.profiles from anon;
grant select on public.schemes to anon, authenticated;
grant select, insert, update, delete on public.saved_schemes to authenticated;
grant select, insert, update, delete on public.application_tracking to authenticated;
grant select, insert, update on public.profiles to authenticated;
