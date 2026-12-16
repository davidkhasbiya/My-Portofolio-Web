-- Phase 20P.2: Project Detail Schema Extension & Gallery Table
-- Non-destructive migration: safe for existing 14 projects.

-- 1. Extend public.projects with optional detail, preview image, and URL columns
alter table public.projects
	add column if not exists overview text,
	add column if not exists problem text,
	add column if not exists solution text,
	add column if not exists features text[] not null default '{}',
	add column if not exists preview_image_path text,
	add column if not exists github_url text,
	add column if not exists live_demo_url text;

-- 2. Create public.project_images for ordered project gallery
create table if not exists public.project_images (
	id uuid primary key default gen_random_uuid(),
	project_id uuid not null references public.projects(id) on delete cascade,
	storage_path text not null unique,
	alt_text text not null default '',
	sort_order integer not null default 0,
	created_at timestamptz not null default now()
);

create index if not exists idx_project_images_project_sort
	on public.project_images (project_id, sort_order, created_at);

-- Explicit table privileges for public.project_images
revoke all privileges
on table public.project_images
from public, anon, authenticated;

grant select
on table public.project_images
to anon, authenticated;

grant insert, update, delete
on table public.project_images
to authenticated;

grant all privileges
on table public.project_images
to service_role;

-- 3. Enable RLS on public.project_images
alter table public.project_images enable row level security;

-- Public can read gallery images only for published projects
drop policy if exists "project_images_public_select_published" on public.project_images;
create policy "project_images_public_select_published"
on public.project_images
for select
to anon, authenticated
using (
	exists (
		select 1 from public.projects
		where projects.id = project_images.project_id
			and projects.status = 'published'
	)
);

-- Admin owner has full CRUD access to project_images
drop policy if exists "project_images_admin_all" on public.project_images;
create policy "project_images_admin_all"
on public.project_images
for all
to authenticated
using (
	exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
)
with check (
	exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);
