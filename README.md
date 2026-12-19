# David — Personal Portfolio Web

Website portfolio personal untuk menampilkan profil, proyek, sertifikat, artikel, dan informasi kontak secara responsif. Konten utama dikelola melalui CMS Admin yang terhubung ke Supabase.

### Preview
<img width="2744" height="1604" alt="image" src="https://github.com/user-attachments/assets/9888df1a-4f90-49f8-ab3b-5327eda3c403" />

**Live preview:** https://davidkhasbiya.vercel.app/

## Fitur

### Website publik

- Home dengan hero, proyek unggulan, artikel terbaru, dan Contact section.
- About dengan profil, perjalanan, pengalaman, minat, skills, education, serta setup perangkat.
- Projects dan halaman Project Detail berdasarkan slug.
- Certificates dengan akses dokumen private sesuai status publikasi.
- Blog dengan daftar artikel dan halaman detail artikel.
- Contact section dan footer yang mengambil konten dari Contact CMS.
- Navbar responsif dan terminal easter egg global.

### Admin CMS

- Home CMS untuk hero dan jumlah proyek/artikel yang ditampilkan.
- About CMS untuk profil dan seluruh konten About.
- Projects CMS dan Project Detail CMS, termasuk gambar utama serta gallery.
- Certificates CMS.
- Blog CMS.
- Contact CMS.
- Autentikasi dan authorization server-side untuk akses owner/admin.

## Tech Stack

- [Astro 7](https://astro.build/) dengan [Vercel adapter](https://docs.astro.build/en/guides/integrations-guide/vercel/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Supabase](https://supabase.com/) PostgreSQL, Auth, dan Storage
- `@supabase/ssr` dan `@supabase/supabase-js`
- Node.js `>=22.12.0`

## Struktur Proyek

```text
/
├── public/                         # Aset statis seperti favicon dan avatar fallback
├── src/
│   ├── components/                 # Komponen public dan form Admin CMS
│   ├── layouts/                    # Layout public dan AdminLayout
│   ├── lib/
│   │   ├── auth/                   # requireAdmin dan proteksi halaman admin
│   │   ├── repositories/           # Akses data server-side ke Supabase
│   │   ├── supabase/               # Supabase browser/server client
│   │   └── validation/             # Validasi payload CMS
│   └── pages/
│       ├── admin/                  # Halaman Admin CMS
│       ├── api/                    # Endpoint Auth dan Admin API
│       ├── blog/                   # Halaman blog dan detail artikel
│       ├── about.astro
│       ├── certificates.astro
│       ├── index.astro
│       └── projects.astro
├── supabase/
│   ├── migrations/                 # Schema, RLS, Storage policy, dan perubahan CMS
│   ├── seed/                       # Seed awal yang dapat dijalankan manual
│   └── rollback/                   # SQL rollback terdokumentasi
├── astro.config.mjs
├── package.json
└── .env.example
```

Repository dan Supabase client digunakan di server-side Astro. Public page hanya membaca data published melalui repository yang sesuai, sedangkan perubahan CMS dilakukan melalui endpoint Admin yang dilindungi.

## Environment Variables

Buat file `.env.local` berdasarkan `.env.example`:

```env
PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

- `PUBLIC_SUPABASE_URL`: URL project Supabase.
- `PUBLIC_SUPABASE_ANON_KEY`: anon/publishable key yang digunakan oleh Supabase client.

Nilai pada contoh di atas hanyalah placeholder. Jangan menaruh service-role key, password, access token, atau credential lain di frontend maupun repository. `.env.local` tidak boleh di-commit.

## Supabase Setup

1. Buat atau gunakan project Supabase.
2. Siapkan environment variable pada `.env.local`.
3. Jalankan migration dalam urutan timestamp melalui Supabase SQL Editor atau workflow database yang disetujui.
4. Jalankan seed yang diperlukan secara manual untuk konten awal.
5. Buat user owner melalui Supabase Auth.
6. Daftarkan user tersebut pada `public.admin_users` sesuai provisioning admin yang berlaku di project.

Migration CMS mencakup Home, About, Projects, Project Detail, Certificates, Blog, Contact, RLS, dan Storage policy. Migration terbaru untuk private portfolio media adalah:

`supabase/migrations/202612190003_portfolio_media_private.sql`

Migration tersebut telah diterapkan pada Supabase production. Bucket `portfolio-media` bersifat private; asset yang terkait konten published diakses public melalui signed URL, sementara admin yang terotorisasi dapat mengelola asset. Object dan Storage path dipertahankan.

Bucket `certificates-private` juga tetap private. Akses file mengikuti policy certificate published dan akses admin, sesuai konfigurasi Storage yang ada.

Jangan menjalankan migration atau seed terhadap database production tanpa meninjau urutan, backup, dan dampaknya terlebih dahulu.

## Menjalankan Secara Lokal

```bash
git clone https://github.com/davidkhasbiya/portfolio.git
cd portfolio
npm install
```

Salin `.env.example` menjadi `.env.local`, isi konfigurasi Supabase secara lokal, lalu jalankan:

```bash
npm run dev
```

Buka `http://localhost:4321`.

Untuk memeriksa build production:

```bash
npm run build
```

Preview hasil build dapat dijalankan dengan:

```bash
npm run preview
```

## Deployment ke Vercel

Project menggunakan `@astrojs/vercel` melalui `astro.config.mjs`. Hubungkan repository ke Vercel dan gunakan build command dari project:

```bash
npm run build
```

Tambahkan `PUBLIC_SUPABASE_URL` dan `PUBLIC_SUPABASE_ANON_KEY` pada Environment Variables Vercel untuk environment deployment yang diperlukan. Jangan menambahkan service-role key ke bundle atau environment yang dapat diakses browser.

## Catatan Keamanan

- Halaman Admin dan endpoint mutasi menggunakan autentikasi serta authorization server-side.
- Database menggunakan Row Level Security (RLS) dan policy berbasis admin/published status.
- `portfolio-media` adalah private bucket dan menggunakan signed URL untuk asset publik yang terkait konten published.
- `certificates-private` adalah private bucket dengan akses berdasarkan policy certificate.
- Service-role key tidak boleh digunakan di frontend.
- Payload Admin divalidasi server-side dan operasi mutasi menggunakan proteksi same-origin sesuai pola project.
- Jangan commit `.env.local`, credential, token, atau secret ke repository.

Signed URL portfolio media belum dianggap sepenuhnya terverifikasi secara runtime setelah perubahan visibility bucket. Verifikasi runtime terhadap Supabase tetap perlu dilakukan sebelum menyatakan alur tersebut selesai sepenuhnya.
