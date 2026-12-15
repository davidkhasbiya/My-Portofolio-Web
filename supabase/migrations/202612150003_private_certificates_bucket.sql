-- Phase 20H.1: Private Bucket for Certificate PDFs with Database-Backed RLS
-- Ensures draft PDFs cannot be accessed publicly even if their storage path is known.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
	'certificates-private',
	'certificates-private',
	false,
	5242880, -- 5 MB
	array['application/pdf']
)
on conflict (id) do update
set
	public = excluded.public,
	file_size_limit = excluded.file_size_limit,
	allowed_mime_types = excluded.allowed_mime_types;

-- Public (anon + authenticated) can only read/sign objects linked to a published certificate
drop policy if exists "certificates_private_public_read_published" on storage.objects;
create policy "certificates_private_public_read_published"
on storage.objects
for select
to anon, authenticated
using (
	bucket_id = 'certificates-private'
	and exists (
		select 1
		from public.certificates c
		where c.pdf_path = storage.objects.name
			and c.status = 'published'
	)
);

-- Admin owner can read (including drafts), insert, update, and delete
drop policy if exists "certificates_private_admin_read" on storage.objects;
create policy "certificates_private_admin_read"
on storage.objects
for select
to authenticated
using (
	bucket_id = 'certificates-private'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);

drop policy if exists "certificates_private_admin_insert" on storage.objects;
create policy "certificates_private_admin_insert"
on storage.objects
for insert
to authenticated
with check (
	bucket_id = 'certificates-private'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);

drop policy if exists "certificates_private_admin_update" on storage.objects;
create policy "certificates_private_admin_update"
on storage.objects
for update
to authenticated
using (
	bucket_id = 'certificates-private'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
)
with check (
	bucket_id = 'certificates-private'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);

drop policy if exists "certificates_private_admin_delete" on storage.objects;
create policy "certificates_private_admin_delete"
on storage.objects
for delete
to authenticated
using (
	bucket_id = 'certificates-private'
	and exists (
		select 1 from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);
