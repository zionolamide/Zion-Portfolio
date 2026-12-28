-- ============================================================================
-- Zion Portfolio - Supabase / PostgreSQL schema reference
-- Matches the live project tables:
--   profile_sections, skills, services, experience, education,
--   portfolio_items, inquiries
-- plus RLS policies, storage bucket portfolio-assets and public.is_admin().
--
-- NOTE: public.is_admin() already exists in the live project. It is intentionally
-- not overwritten here. Configure your Auth UUID inside public.is_admin(), e.g.:
--   create or replace function public.is_admin()
--   returns boolean language sql stable security definer set search_path = public as $$
--     select auth.uid() = 'YOUR-AUTH-USER-UUID'::uuid;
--   $$;
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables (UUID primary keys)
-- ---------------------------------------------------------------------------
create table if not exists public.profile_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text,
  title text,
  content text,
  metadata jsonb,
  is_visible boolean default true,
  sort_order integer default 0,
  updated_at timestamptz default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  is_visible boolean default true,
  sort_order integer default 0
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  is_visible boolean default true,
  sort_order integer default 0
);

create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  organization text,
  period text,
  description text,
  is_visible boolean default true,
  sort_order integer default 0
);

create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  qualification text not null,
  institution text,
  period text,
  description text,
  is_visible boolean default true,
  sort_order integer default 0
);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text,
  live_url text,
  media_path text,
  tags text[],
  is_visible boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  url text,
  needs_url boolean default false
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_skills_sort on public.skills (sort_order);
create index if not exists idx_services_sort on public.services (sort_order);
create index if not exists idx_experience_sort on public.experience (sort_order);
create index if not exists idx_education_sort on public.education (sort_order);
create index if not exists idx_portfolio_visibility on public.portfolio_items (is_visible);
create index if not exists idx_portfolio_sort on public.portfolio_items (sort_order);
create index if not exists idx_inquiries_read on public.inquiries (is_read);

-- ---------------------------------------------------------------------------
-- Row Level Security: public reads only is_visible = true; admins via is_admin()
-- ---------------------------------------------------------------------------
alter table public.profile_sections enable row level security;
alter table public.skills enable row level security;
alter table public.services enable row level security;
alter table public.experience enable row level security;
alter table public.education enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.inquiries enable row level security;

drop policy if exists "profile_sections public read" on public.profile_sections;
create policy "profile_sections public read"
  on public.profile_sections for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "profile_sections admin write" on public.profile_sections;
create policy "profile_sections admin write"
  on public.profile_sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "skills public read" on public.skills;
create policy "skills public read"
  on public.skills for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "skills admin write" on public.skills;
create policy "skills admin write"
  on public.skills for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "services public read" on public.services;
create policy "services public read"
  on public.services for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "services admin write" on public.services;
create policy "services admin write"
  on public.services for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "experience public read" on public.experience;
create policy "experience public read"
  on public.experience for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "experience admin write" on public.experience;
create policy "experience admin write"
  on public.experience for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "education public read" on public.education;
create policy "education public read"
  on public.education for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "education admin write" on public.education;
create policy "education admin write"
  on public.education for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "portfolio_items public read" on public.portfolio_items;
create policy "portfolio_items public read"
  on public.portfolio_items for select
  to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists "portfolio_items admin write" on public.portfolio_items;
create policy "portfolio_items admin write"
  on public.portfolio_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "inquiries admin all" on public.inquiries;
create policy "inquiries admin all"
  on public.inquiries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "inquiries public insert" on public.inquiries;
create policy "inquiries public insert"
  on public.inquiries for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 2 and 100
    and char_length(btrim(email)) between 5 and 190
    and btrim(email) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and char_length(btrim(message)) between 10 and 5000
    and is_read = false
  );

-- ---------------------------------------------------------------------------
-- Storage bucket portfolio-assets (public read, admin-only writes)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "portfolio_assets_public_read" on storage.objects;
create policy "portfolio_assets_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'portfolio-assets');

drop policy if exists "portfolio_assets_admin_insert" on storage.objects;
create policy "portfolio_assets_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "portfolio_assets_admin_update" on storage.objects;
create policy "portfolio_assets_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin())
  with check (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "portfolio_assets_admin_delete" on storage.objects;
create policy "portfolio_assets_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin());
