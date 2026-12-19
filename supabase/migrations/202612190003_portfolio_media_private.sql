-- Phase 24.4.1: Make portfolio-media private and gate reads by published CMS records.
-- Draft only: do not run until Storage inventory and signed-URL runtime tests are approved.

update storage.buckets
set public = false
where id = 'portfolio-media';

drop policy if exists "portfolio_media_public_read" on storage.objects;
drop policy if exists "portfolio_media_public_read_published" on storage.objects;

create policy "portfolio_media_public_read_published"
on storage.objects
for select
to anon, authenticated
using (
	bucket_id = 'portfolio-media'
	and (
		exists (
			select 1 from public.about_profiles ap
			where ap.profile_image_path = storage.objects.name
				and ap.status = 'published'
		)
		or exists (
			select 1 from public.projects p
			where p.preview_image_path = storage.objects.name
				and p.status = 'published'
		)
		or exists (
			select 1
			from public.project_images pi
			join public.projects p on p.id = pi.project_id
			where pi.storage_path = storage.objects.name
				and p.status = 'published'
		)
	)
);

drop policy if exists "portfolio_media_admin_read" on storage.objects;
create policy "portfolio_media_admin_read"
on storage.objects
for select
to authenticated
using (
	bucket_id = 'portfolio-media'
	and exists (
		select 1
		from public.admin_users
		where admin_users.user_id = auth.uid()
	)
);
