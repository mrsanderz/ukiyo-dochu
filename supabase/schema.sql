create table if not exists public.franchises (
  id text primary key,
  title text not null,
  subtitle text not null,
  artist text not null,
  period text not null,
  planned_count integer not null,
  status text not null check (status in ('prototype', 'planned'))
);

create table if not exists public.series (
  id text primary key,
  franchise_id text not null references public.franchises(id) on delete cascade,
  title text not null,
  subtitle text not null,
  artist text not null,
  period text not null,
  source_count integer not null,
  planned_count integer not null
);

create table if not exists public.spots (
  id text primary key,
  series_id text not null references public.series(id) on delete cascade,
  number text not null,
  title text not null,
  title_ja text not null,
  modern_place text not null,
  ward text not null,
  lat double precision not null,
  lng double precision not null,
  radius_m integer not null,
  confidence text not null check (confidence in ('exact', 'estimated', 'multi_candidate')),
  route text not null,
  tags text[] not null default '{}',
  summary text not null,
  location_note text not null,
  observation_tip text not null,
  artwork_label text not null,
  museum_label text not null,
  source_url text not null,
  modern_prompt text not null
);

create table if not exists public.spot_candidates (
  id bigint generated always as identity primary key,
  spot_id text not null references public.spots(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  label text not null
);

create table if not exists public.route_badges (
  id text primary key,
  series_id text not null references public.series(id) on delete cascade,
  title text not null,
  route text not null,
  description text not null
);

create table if not exists public.route_badge_spots (
  badge_id text not null references public.route_badges(id) on delete cascade,
  spot_id text not null references public.spots(id) on delete cascade,
  primary key (badge_id, spot_id)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.collections (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  spot_id text not null references public.spots(id) on delete cascade,
  collected_at timestamptz not null default now(),
  collected_lat double precision,
  collected_lng double precision,
  distance_m integer,
  method text not null default 'gps',
  unique (user_id, spot_id)
);

create table if not exists public.photo_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  spot_id text not null references public.spots(id) on delete cascade,
  image_path text not null,
  captured_at timestamptz,
  lat double precision,
  lng double precision,
  moderation_status text not null default 'pending'
);

create table if not exists public.user_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null references public.route_badges(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.photo_submissions enable row level security;
alter table public.user_badges enable row level security;

create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id);

create policy "profiles_upsert_own" on public.profiles
for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
for update using (auth.uid() = id);

create policy "collections_select_own" on public.collections
for select using (auth.uid() = user_id);

create policy "collections_insert_own" on public.collections
for insert with check (auth.uid() = user_id);

create policy "collections_update_own" on public.collections
for update using (auth.uid() = user_id);

create policy "photo_submissions_select_own" on public.photo_submissions
for select using (auth.uid() = user_id);

create policy "photo_submissions_insert_own" on public.photo_submissions
for insert with check (auth.uid() = user_id);

create policy "user_badges_select_own" on public.user_badges
for select using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', false)
on conflict (id) do nothing;

create policy "spot_photos_upload_own" on storage.objects
for insert to authenticated
with check (bucket_id = 'spot-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "spot_photos_select_own" on storage.objects
for select to authenticated
using (bucket_id = 'spot-photos' and auth.uid()::text = (storage.foldername(name))[1]);
