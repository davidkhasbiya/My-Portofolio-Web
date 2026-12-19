-- Phase 22.2: Idempotent seed for the current hardcoded Contact section and footer.
-- Run manually after 202612190001_contact_cms_schema.sql.
-- Existing singleton content is never overwritten.

insert into public.contact_profiles (
	singleton_key,
	section_label,
	heading,
	description,
	email,
	email_cta_label,
	whatsapp_url,
	github_url,
	linkedin_url,
	instagram_url,
	footer_cta_text,
	status
)
select
	'default',
	'Kontak',
	'Tertarik berdiskusi atau berkolaborasi?',
	'Saya terbuka untuk diskusi seputar pengembangan perangkat lunak, proyek kolaborasi, maupun bertukar pikiran tentang teknologi.',
	'davidk3476@gmail.com',
	'Kirim Email',
	'https://wa.me/6281249495453',
	'https://github.com/davidkhasbiya',
	'https://www.linkedin.com/in/ahmad-david-khasbiya-200101374/',
	'https://instagram.com/davidkhasbiya',
	'Tertarik ngulik bareng? Let''s chat.',
	'published'
where not exists (
	select 1
	from public.contact_profiles
	where singleton_key = 'default'
);
