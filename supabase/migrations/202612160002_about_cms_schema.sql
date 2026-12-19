-- Phase 21.2: About Page CMS schema
-- Non-destructive and safe to run once after the existing CMS migrations.

create table if not exists public.about_profiles (
	id uuid primary key default gen_random_uuid(),
	singleton_key text not null default 'default' check (singleton_key = 'default'),
	name text not null,
	headline text not null default '',
	short_description text not null default '',
	about_me text not null default '',
	journey_introduction text not null default '',
	interests_introduction text not null default '',
	direction_title text not null default '',
	direction_description text not null default '',
	profile_image_path text,
	status text not null default 'draft' check (status in ('draft', 'published')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (singleton_key)
);

create table if not exists public.about_journey_items (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	period text not null,
	title text not null,
	description text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_experiences (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	period text not null,
	organization text not null,
	position text not null,
	description text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_interests (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	title text not null,
	description text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_skill_groups (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	title text not null,
	description text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_skills (
	id uuid primary key default gen_random_uuid(),
	group_id uuid not null references public.about_skill_groups(id) on delete cascade,
	name text not null,
	additional_info text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_education (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	institution text not null,
	program text not null,
	period text not null,
	description text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.about_setup_items (
	id uuid primary key default gen_random_uuid(),
	profile_id uuid not null references public.about_profiles(id) on delete cascade,
	item_type text not null check (item_type in ('operating_system', 'device')),
	name text not null,
	details text not null default '',
	label text not null default '',
	sort_order integer not null default 0 check (sort_order >= 0),
	is_visible boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_about_journey_profile_sort
	on public.about_journey_items (profile_id, sort_order, created_at);
create index if not exists idx_about_experiences_profile_sort
	on public.about_experiences (profile_id, sort_order, created_at);
create index if not exists idx_about_interests_profile_sort
	on public.about_interests (profile_id, sort_order, created_at);
create index if not exists idx_about_skill_groups_profile_sort
	on public.about_skill_groups (profile_id, sort_order, created_at);
create index if not exists idx_about_skills_group_sort
	on public.about_skills (group_id, sort_order, created_at);
create index if not exists idx_about_education_profile_sort
	on public.about_education (profile_id, sort_order, created_at);
create index if not exists idx_about_setup_profile_type_sort
	on public.about_setup_items (profile_id, item_type, sort_order, created_at);

drop trigger if exists trg_about_profiles_updated_at on public.about_profiles;
create trigger trg_about_profiles_updated_at
before update on public.about_profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_journey_items_updated_at on public.about_journey_items;
create trigger trg_about_journey_items_updated_at
before update on public.about_journey_items
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_experiences_updated_at on public.about_experiences;
create trigger trg_about_experiences_updated_at
before update on public.about_experiences
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_interests_updated_at on public.about_interests;
create trigger trg_about_interests_updated_at
before update on public.about_interests
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_skill_groups_updated_at on public.about_skill_groups;
create trigger trg_about_skill_groups_updated_at
before update on public.about_skill_groups
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_skills_updated_at on public.about_skills;
create trigger trg_about_skills_updated_at
before update on public.about_skills
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_education_updated_at on public.about_education;
create trigger trg_about_education_updated_at
before update on public.about_education
for each row execute function public.set_updated_at();

drop trigger if exists trg_about_setup_items_updated_at on public.about_setup_items;
create trigger trg_about_setup_items_updated_at
before update on public.about_setup_items
for each row execute function public.set_updated_at();

revoke all privileges on table
	public.about_profiles,
	public.about_journey_items,
	public.about_experiences,
	public.about_interests,
	public.about_skill_groups,
	public.about_skills,
	public.about_education,
	public.about_setup_items
from public, anon, authenticated;

grant select on table
	public.about_profiles,
	public.about_journey_items,
	public.about_experiences,
	public.about_interests,
	public.about_skill_groups,
	public.about_skills,
	public.about_education,
	public.about_setup_items
to anon, authenticated;

grant insert, update, delete on table
	public.about_profiles,
	public.about_journey_items,
	public.about_experiences,
	public.about_interests,
	public.about_skill_groups,
	public.about_skills,
	public.about_education,
	public.about_setup_items
to authenticated;

grant all privileges on table
	public.about_profiles,
	public.about_journey_items,
	public.about_experiences,
	public.about_interests,
	public.about_skill_groups,
	public.about_skills,
	public.about_education,
	public.about_setup_items
to service_role;

alter table public.about_profiles enable row level security;
alter table public.about_journey_items enable row level security;
alter table public.about_experiences enable row level security;
alter table public.about_interests enable row level security;
alter table public.about_skill_groups enable row level security;
alter table public.about_skills enable row level security;
alter table public.about_education enable row level security;
alter table public.about_setup_items enable row level security;

drop policy if exists "about_profiles_public_select_published" on public.about_profiles;
create policy "about_profiles_public_select_published"
on public.about_profiles
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "about_profiles_admin_all" on public.about_profiles;
create policy "about_profiles_admin_all"
on public.about_profiles
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_journey_public_select_visible" on public.about_journey_items;
create policy "about_journey_public_select_visible"
on public.about_journey_items
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_journey_admin_all" on public.about_journey_items;
create policy "about_journey_admin_all"
on public.about_journey_items
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_experiences_public_select_visible" on public.about_experiences;
create policy "about_experiences_public_select_visible"
on public.about_experiences
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_experiences_admin_all" on public.about_experiences;
create policy "about_experiences_admin_all"
on public.about_experiences
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_interests_public_select_visible" on public.about_interests;
create policy "about_interests_public_select_visible"
on public.about_interests
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_interests_admin_all" on public.about_interests;
create policy "about_interests_admin_all"
on public.about_interests
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_skill_groups_public_select_visible" on public.about_skill_groups;
create policy "about_skill_groups_public_select_visible"
on public.about_skill_groups
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_skill_groups_admin_all" on public.about_skill_groups;
create policy "about_skill_groups_admin_all"
on public.about_skill_groups
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_skills_public_select_visible" on public.about_skills;
create policy "about_skills_public_select_visible"
on public.about_skills
for select
to anon, authenticated
using (is_visible and exists (
	select 1 from public.about_skill_groups
	join public.about_profiles on about_profiles.id = about_skill_groups.profile_id
	where about_skill_groups.id = group_id
		and about_skill_groups.is_visible
		and about_profiles.status = 'published'
));

drop policy if exists "about_skills_admin_all" on public.about_skills;
create policy "about_skills_admin_all"
on public.about_skills
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_education_public_select_visible" on public.about_education;
create policy "about_education_public_select_visible"
on public.about_education
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_education_admin_all" on public.about_education;
create policy "about_education_admin_all"
on public.about_education
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));

drop policy if exists "about_setup_public_select_visible" on public.about_setup_items;
create policy "about_setup_public_select_visible"
on public.about_setup_items
for select
to anon, authenticated
using (is_visible and exists (select 1 from public.about_profiles where about_profiles.id = profile_id and about_profiles.status = 'published'));

drop policy if exists "about_setup_admin_all" on public.about_setup_items;
create policy "about_setup_admin_all"
on public.about_setup_items
for all
to authenticated
using (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where admin_users.user_id = auth.uid()));
