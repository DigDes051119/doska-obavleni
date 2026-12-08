-- ============================================================================
-- Доска объявлений и услуги — Supabase Database Schema, RLS & Storage
-- ============================================================================

-- 1. Extensions
create extension if not exists "pgcrypto";

-- 2. Custom Types
do $$ begin
  create type public.listing_type as enum ('ad', 'service');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.listing_status as enum ('active', 'archived', 'draft');
exception when duplicate_object then null;
end $$;

-- 3. Profiles Table (synced with auth.users / Google OAuth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  phone text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger to auto-create profile on Google OAuth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', '')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
    avatar_url = coalesce(nullif(excluded.avatar_url, ''), public.profiles.avatar_url),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Categories Table
create table if not exists public.categories (
  id serial primary key,
  slug text not null unique,
  name text not null,
  type public.listing_type not null,
  icon text not null default 'tag',
  sort_order int not null default 0
);

alter table public.categories enable row level security;

create policy "Categories are viewable by everyone"
  on public.categories for select
  using (true);

-- Seed default categories (для родителей и детей)
insert into public.categories (slug, name, type, icon, sort_order) values
  -- Объявления (ads)
  ('kids-clothes', 'Детская одежда', 'ad', 'shirt', 1),
  ('strollers', 'Коляски и автокресла', 'ad', 'baby', 2),
  ('diapers-care', 'Подгузники и уход', 'ad', 'sparkles', 3),
  ('toys-books', 'Игрушки и книги', 'ad', 'blocks', 4),
  ('kids-furniture', 'Детская мебель', 'ad', 'bed', 5),
  ('feeding', 'Питание и кормление', 'ad', 'utensils', 6),
  ('free-giveaway', 'Отдам даром', 'ad', 'gift', 7),
  ('other-ads', 'Другое', 'ad', 'package', 8),
  -- Услуги (services)
  ('pediatrician', 'Педиатр и врачи', 'service', 'stethoscope', 1),
  ('nanny', 'Няня и присмотр', 'service', 'heart', 2),
  ('kids-massage', 'Детский массаж', 'service', 'hand-heart', 3),
  ('speech-dev', 'Логопед и развитие', 'service', 'graduation-cap', 4),
  ('photo', 'Фотосессия', 'service', 'camera', 5),
  ('party', 'Аниматоры и праздники', 'service', 'party-popper', 6),
  ('other-services', 'Другие услуги', 'service', 'briefcase', 7)
on conflict (slug) do nothing;

-- 5. Listings Table (Объявления и Услуги)
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id int not null references public.categories(id) on delete restrict,
  type public.listing_type not null,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 3000),
  price numeric(12, 2) check (price is null or price >= 0),
  currency text not null default 'KZT',
  location text,
  images text[] not null default '{}',
  status public.listing_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast filtering & search
create index if not exists idx_listings_type_status_created
  on public.listings (type, status, created_at desc);

create index if not exists idx_listings_category
  on public.listings (category_id);

create index if not exists idx_listings_user
  on public.listings (user_id, created_at desc);

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_listings_updated_at on public.listings;
create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

alter table public.listings enable row level security;

create policy "Active listings are viewable by everyone"
  on public.listings for select
  using (status = 'active' or auth.uid() = user_id);

create policy "Authenticated users can create listings"
  on public.listings for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own listings"
  on public.listings for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own listings"
  on public.listings for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. Storage Bucket for Listing Images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

create policy "Listing images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "Authenticated users can upload listing images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own listing images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
