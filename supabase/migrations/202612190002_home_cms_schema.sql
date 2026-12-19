-- Phase 23.2: Home CMS singleton schema.
-- Run manually after the existing CMS migrations.

create table if not exists public.home_profiles (
	 id uuid primary key default gen_random_uuid(),
	 singleton_key text not null default 'default' check (singleton_key = 'default'),
	 hero_status_label text not null default '',
	 hero_introduction text not null default '',
	 hero_primary_cta_label text not null default '',
	 hero_primary_cta_href text not null default '',
	 hero_secondary_cta_label text not null default '',
	 hero_secondary_cta_href text not null default '',
	 featured_projects_limit integer not null default 2 check (featured_projects_limit between 1 and 6),
	 latest_articles_limit integer not null default 2 check (latest_articles_limit between 1 and 6),
	 status text not null default 'draft' check (status in ('draft', 'published')),
	 created_at timestamptz not null default now(),
	 updated_at timestamptz not null default now(),
	 unique (singleton_key)
);

drop trigger if exists trg_home_profiles_updated_at on public.home_profiles;
create trigger trg_home_profiles_updated_at
before update on public.home_profiles
for each row execute function public.set_updated_at();

revoke all privileges on table public.home_profiles from public, anon, authenticated;

grant select on table public.home_profiles to anon, authenticated;
grant update on table public.home_profiles to authenticated;
grant all privileges on table public.home_profiles to service_role;

alter table public.home_profiles enable row level security;

drop policy if exists "home_profiles_public_select_published" on public.home_profiles;
create policy "home_profiles_public_select_published"
on public.home_profiles
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "home_profiles_admin_select" on public.home_profiles;
create policy "home_profiles_admin_select"
on public.home_profiles
for select
to authenticated
using (exists (
	select 1
	from public.admin_users
	where admin_users.user_id = auth.uid()
));

drop policy if exists "home_profiles_admin_update" on public.home_profiles;
create policy "home_profiles_admin_update"
on public.home_profiles
for update
to authenticated
using (exists (
	select 1
	from public.admin_users
	where admin_users.user_id = auth.uid()
))
with check (exists (
	select 1
	from public.admin_users
	where admin_users.user_id = auth.uid()
));
