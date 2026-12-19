-- Phase 21.2: Idempotent seed for the current static About page.
-- Run manually after 202612160002_about_cms_schema.sql.
-- Education is intentionally left empty because no education history is hardcoded on the current page.

insert into public.about_profiles (
	id,
	singleton_key,
	name,
	headline,
	short_description,
	about_me,
	journey_introduction,
	interests_introduction,
	direction_title,
	direction_description,
	status
)
values (
	'00000000-0000-0000-0000-000000000021',
	'default',
	'Ahmad David Khasbiya',
	'Software Development Enthusiast',
	'Saya adalah mahasiswa Ilmu Komputer Universitas Brawijaya dan Software Development Enthusiast. Saya tertarik pada cara membangun perangkat lunak yang bersih, efisien, dan mudah dipahami.',
	'Di luar jam kuliah, saya mengeksperimen dengan kustomisasi Linux, mendalami rekayasa perangkat lunak modern, dan mengerjakan proyek web dari antarmuka hingga basis data.',
	'Mulai dari HTML sederhana, berkembang melalui tantangan dan bootcamp, lalu mendalami pengembangan full-stack.',
	'',
	'Terus Belajar dan Membangun',
	'Saya ingin melanjutkan proses belajar di bidang full-stack development, khususnya dengan fondasi yang lebih kuat, arsitektur yang terstruktur, dan kolaborasi pada proyek yang memberi masalah nyata untuk diselesaikan.',
	'published'
)
on conflict (singleton_key) do nothing;

insert into public.about_journey_items (profile_id, period, title, description, sort_order)
select p.id, seed.period, seed.title, seed.description, seed.sort_order
from public.about_profiles p
cross join (values
	('2025', 'Percikan Pertama', 'Belajar HTML sederhana sebelum masuk semester 1, lalu mengenal React melalui ajang Hackathon Imphnen x Kolosal.ai.', 0),
	('2026', 'Formalizing the Fundamentals', 'Menjalani bootcamp Fullstack Developer Dicoding x DBS Foundation dan menyelesaikannya pada awal Juni, setelah sebelumnya mencoba tantangan dan hackathon mandiri.', 1),
	('Semester 2', 'Building Beyond the Frontend', 'Memperdalam Java, basis data, sistem operasi, Docker, serta membangun KongsiStok sebagai proyek full-stack terintegrasi AI.', 2)
) as seed(period, title, description, sort_order)
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_journey_items existing
		where existing.profile_id = p.id and existing.period = seed.period and existing.title = seed.title
	);

insert into public.about_experiences (profile_id, period, organization, position, description, sort_order)
select p.id, '2026', 'Intrivia 2026 · FILKOM UB', 'Staff Perlengkapan', 'Berkontribusi dalam kegiatan pengenalan akademik di Departemen Teknik Informatika FILKOM UB dengan mengelola logistik, mempersiapkan kebutuhan teknis lapangan, dan mendukung operasional fasilitas.', 0
from public.about_profiles p
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_experiences existing
		where existing.profile_id = p.id and existing.organization = 'Intrivia 2026 · FILKOM UB' and existing.position = 'Staff Perlengkapan'
	);

insert into public.about_interests (profile_id, title, description, sort_order)
select p.id, seed.title, seed.description, seed.sort_order
from public.about_profiles p
cross join (values
	('Web Development', 'Membangun aplikasi dari antarmuka hingga integrasi data dan backend.', 0),
	('UI/UX Design', 'Mengolah wireframe dan desain sistem dengan Figma untuk kebutuhan kompetisi.', 1),
	('Systems & DevOps', 'Memahami sistem operasi, virtualisasi, Docker, dan lingkungan Linux.', 2)
) as seed(title, description, sort_order)
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_interests existing
		where existing.profile_id = p.id and existing.title = seed.title
	);

insert into public.about_skill_groups (profile_id, title, sort_order)
select p.id, seed.title, seed.sort_order
from public.about_profiles p
cross join (values
	('Languages & Core', 0),
	('Web Development', 1),
	('Data & Tools', 2),
	('Environment', 3)
) as seed(title, sort_order)
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_skill_groups existing
		where existing.profile_id = p.id and existing.title = seed.title
	);

insert into public.about_skills (group_id, name, sort_order)
select g.id, seed.name, seed.sort_order
from public.about_skill_groups g
join public.about_profiles p on p.id = g.profile_id
join (values
	('Languages & Core', 'Java', 0), ('Languages & Core', 'HTML5', 1), ('Languages & Core', 'CSS3', 2), ('Languages & Core', 'JavaScript', 3), ('Languages & Core', 'TypeScript', 4), ('Languages & Core', 'SQL', 5),
	('Web Development', 'React', 0), ('Web Development', 'Astro', 1), ('Web Development', 'Tailwind CSS', 2), ('Web Development', 'Node.js', 3), ('Web Development', 'Express.js', 4),
	('Data & Tools', 'Supabase', 0), ('Data & Tools', 'Firebase', 1), ('Data & Tools', 'Docker', 2), ('Data & Tools', 'Git & GitHub', 3), ('Data & Tools', 'Vercel', 4), ('Data & Tools', 'VS Code', 5),
	('Environment', 'Windows 11', 0), ('Environment', 'Linux Mint', 1), ('Environment', 'Figma', 2)
) as seed(group_title, name, sort_order) on seed.group_title = g.title
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_skills existing
		where existing.group_id = g.id and existing.name = seed.name
	);

insert into public.about_setup_items (profile_id, item_type, name, details, label, sort_order)
select p.id, seed.item_type, seed.name, seed.details, seed.label, seed.sort_order
from public.about_profiles p
cross join (values
	('device', 'Asus Vivobook 14 Pro OLED', 'Ryzen 7 5800H · 8GB RAM · 512GB SSD · RTX 3050', 'Daily Driver', 0),
	('device', 'Toshiba Laptop (Legacy)', 'Intel i3 4th Gen · 8GB RAM · Linux Mint OS', 'Linux Lab', 1)
) as seed(item_type, name, details, label, sort_order)
where p.singleton_key = 'default'
	and not exists (
		select 1 from public.about_setup_items existing
		where existing.profile_id = p.id and existing.item_type = seed.item_type and existing.name = seed.name
	);
