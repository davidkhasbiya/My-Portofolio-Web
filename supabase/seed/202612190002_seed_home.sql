-- Phase 23.2: Idempotent seed for the current hardcoded Home hero.
-- Run manually after 202612190002_home_cms_schema.sql.
-- Existing singleton content is never overwritten.

insert into public.home_profiles (
	singleton_key,
	hero_status_label,
	hero_introduction,
	hero_primary_cta_label,
	hero_primary_cta_href,
	hero_secondary_cta_label,
	hero_secondary_cta_href,
	featured_projects_limit,
	latest_articles_limit,
	status
)
select
	'default',
	'Sedang aktif bereksperimen dengan Astro & AI',
	'Saya mahasiswa Ilmu Komputer Universitas Brawijaya dan Software Development Enthusiast yang berfokus pada pengembangan sistem yang bersih, efisien, dan bebas bloatware.',
	'Lihat Proyek',
	'/projects',
	'Hubungi Saya',
	'/#contact',
	2,
	2,
	'published'
where not exists (
	select 1
	from public.home_profiles
	where singleton_key = 'default'
);
