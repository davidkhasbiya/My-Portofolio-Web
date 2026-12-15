-- Phase 19B: Initial CMS Schema (admin_users, projects, certificates, blog_posts)
-- Idempotent where practical; safe for review before manual execution.

create extension if not exists pgcrypto;

-- 1. Owner Allowlist
create table if not exists public.admin_users (
	user_id uuid primary key references auth.users (id) on delete cascade,
	email text not null unique,
	created_at timestamptz not null default now()
);

-- 2. Projects
create table if not exists public.projects (
	id uuid primary key default gen_random_uuid(),
	title text not null,
	slug text not null unique,
	year text not null,
	category text not null check (category in ('software', 'design')),
	stack text[] not null default '{}',
	link_label text not null,
	href text not null,
	external boolean not null default true,
	featured boolean not null default false,
	featured_order integer,
	featured_description text,
	featured_href text,
	featured_stack text[],
	image_path text,
	status text not null default 'draft' check (status in ('draft', 'published')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_projects_status_year on public.projects (status, year desc);
create index if not exists idx_projects_featured on public.projects (featured, featured_order) where featured = true;

-- 3. Certificates
create table if not exists public.certificates (
	id uuid primary key default gen_random_uuid(),
	title text not null,
	issuer text not null,
	year text not null,
	category text not null check (category in ('competition', 'certification')),
	pdf_path text not null,
	description text,
	status text not null default 'draft' check (status in ('draft', 'published')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_certificates_status_category on public.certificates (status, category, year desc);

-- 4. Blog Posts
create table if not exists public.blog_posts (
	id uuid primary key default gen_random_uuid(),
	title text not null,
	slug text not null unique,
	description text not null,
	content text not null,
	tags text[] not null default '{}',
	thumbnail_path text,
	status text not null default 'draft' check (status in ('draft', 'published')),
	published_at timestamptz,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_status_published on public.blog_posts (status, published_at desc);

-- 5. Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists trg_certificates_updated_at on public.certificates;
create trigger trg_certificates_updated_at
before update on public.certificates
for each row execute function public.set_updated_at();

drop trigger if exists trg_blog_posts_updated_at on public.blog_posts;
create trigger trg_blog_posts_updated_at
before update on public.blog_posts
for each row execute function public.set_updated_at();
