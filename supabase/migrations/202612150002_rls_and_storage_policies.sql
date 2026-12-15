-- Phase 19B: Row Level Security (RLS) & Supabase Storage Policies
-- Principle of least privilege: public reads published rows only; owner-only writes.

-- Enable RLS on all tables
alter table public.admin_users enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.blog_posts enable row level security;

-- 1. admin_users policies (non-recursive, no self-enrollment)
drop policy if exists "admin_users_select_self" on public.admin_users;
create policy "admin_users_select_self"
on public.admin_users
for select
to authenticated
using (auth.uid() = user_id);

-- 2. projects policies
drop policy if exists "projects_public_select_published" on public.projects;
create policy "projects_public_select_published"
on public.projects
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "projects_admin_all" on public.projects;
create policy "projects_admin_all"
on public.projects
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

-- 3. certificates policies
drop policy if exists "certificates_public_select_published" on public.certificates;
create policy "certificates_public_select_published"
on public.certificates
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "certificates_admin_all" on public.certificates;
create policy "certificates_admin_all"
on public.certificates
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

-- 4. blog_posts policies
drop policy if exists "blog_posts_public_select_published" on public.blog_posts;
create policy "blog_posts_public_select_published"
on public.blog_posts
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "blog_posts_admin_all" on public.blog_posts;
create policy "blog_posts_admin_all"
on public.blog_posts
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

-- 5. Storage bucket: portfolio-media (public read for published assets, admin-only writes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
	'portfolio-media',
	'portfolio-media',
	true,
	5242880, -- 5 MB
	array['image/webp', 'image/png', 'image/jpeg', 'application/pdf']
)
on conflict (id) do update
set
	public = excluded.public,
	file_size_limit = excluded.file_size_limit,
	allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio_media_public_read" on storage.objects;
create policy "portfolio_media_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'portfolio-media');

drop policy if exists "portfolio_media_admin_insert" on storage.objects;
create policy "portfolio_media_admin_insert"
on storage.objects
for insert
to authenticated
with check (
	bucket_id = 'portfolio-media'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);

drop policy if exists "portfolio_media_admin_update" on storage.objects;
create policy "portfolio_media_admin_update"
on storage.objects
for update
to authenticated
using (
	bucket_id = 'portfolio-media'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
)
with check (
	bucket_id = 'portfolio-media'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);

drop policy if exists "portfolio_media_admin_delete" on storage.objects;
create policy "portfolio_media_admin_delete"
on storage.objects
for delete
to authenticated
using (
	bucket_id = 'portfolio-media'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);
