-- Phase 22.2: Contact CMS singleton schema.
-- Run manually after the existing CMS migrations.

create table if not exists public.contact_profiles (
	 id uuid primary key default gen_random_uuid(),
	 singleton_key text not null default 'default' check (singleton_key = 'default'),
	 section_label text not null,
	 heading text not null,
	 description text not null,
	 email text not null,
	 email_cta_label text not null,
	 whatsapp_url text,
	 github_url text,
	 linkedin_url text,
	 instagram_url text,
	 footer_cta_text text not null,
	 status text not null default 'draft' check (status in ('draft', 'published')),
	 created_at timestamptz not null default now(),
	 updated_at timestamptz not null default now(),
	 unique (singleton_key)
);

drop trigger if exists trg_contact_profiles_updated_at on public.contact_profiles;
create trigger trg_contact_profiles_updated_at
before update on public.contact_profiles
for each row execute function public.set_updated_at();

revoke all privileges on table public.contact_profiles from public, anon, authenticated;

grant select on table public.contact_profiles to anon, authenticated;
grant update on table public.contact_profiles to authenticated;
grant all privileges on table public.contact_profiles to service_role;

alter table public.contact_profiles enable row level security;

drop policy if exists "contact_profiles_public_select_published" on public.contact_profiles;
create policy "contact_profiles_public_select_published"
on public.contact_profiles
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "contact_profiles_admin_select" on public.contact_profiles;
create policy "contact_profiles_admin_select"
on public.contact_profiles
for select
to authenticated
using (exists (
	select 1
	from public.admin_users
	where admin_users.user_id = auth.uid()
));

drop policy if exists "contact_profiles_admin_update" on public.contact_profiles;
create policy "contact_profiles_admin_update"
on public.contact_profiles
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
