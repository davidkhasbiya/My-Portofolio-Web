-- Rollback documentation for 202612190003_portfolio_media_private.sql.
-- Emergency use only after reviewing the impact. Do not run automatically.
-- WARNING: this rollback restores public read access to every object in
-- portfolio-media, including objects not referenced by published CMS rows.

update storage.buckets
set public = true
where id = 'portfolio-media';

drop policy if exists "portfolio_media_public_read_published" on storage.objects;
drop policy if exists "portfolio_media_admin_read" on storage.objects;
drop policy if exists "portfolio_media_public_read" on storage.objects;

create policy "portfolio_media_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'portfolio-media');
