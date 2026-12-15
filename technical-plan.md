# Technical Plan — David Personal Portfolio CMS

> Status: Planning draft  
> Basis: Audit of `My-Portofolio-Web.zip`  
> Approach: Incremental enhancement of the existing codebase. No framework rewrite.

## 1. Goals

Build on top of the existing Astro portfolio so the owner can manage portfolio content through a private, unlisted, owner-only admin dashboard, without editing `.astro` source files for routine content updates. The public website must not advertise or link to the admin area anywhere.

### Content that should be editable from Admin

- Profile name, headline, introduction, About biography, portrait, availability text.
- Education and experience entries.
- Skills and technology categories.
- Projects, project preview/cover images, screenshot gallery, tech stack, GitHub/live-demo links, featured status, publication status.
- Certificates and achievements, including PDF/image uploads.
- Blog articles, categories/tags, thumbnails, publication status.
- Contact details and social links.

### Changes that still require code changes

Admin manages content, not the website's underlying design or behavior. Changes to layout, typography system, navigation structure, new features, validation rules, and application logic still require code changes and deployment.

## 2. Existing Codebase Audit

| Area | Verified state in uploaded ZIP |
|---|---|
| Framework | Astro `6.4.7` in `package-lock.json` |
| Styling | Tailwind CSS `4.3.1` through `@tailwindcss/vite` |
| Language | TypeScript configuration present |
| Astro config | Tailwind Vite plugin only; no server adapter configured |
| Rendering | Static-by-default; blog detail uses `getStaticPaths()` |
| Supabase | No Supabase package in `package.json` |
| Routes | `/`, `/about`, `/projects`, `/blog`, `/blog/[...slug]` |
| Navbar | Global in `src/layouts/Layout.astro`; current links are Home, About, Projects, Blog, and theme toggle |
| Blog | 8 Markdown files in `src/content/blog/` |
| Projects | 14 hardcoded project rows in `src/pages/projects.astro`; featured projects are separately hardcoded in `src/pages/index.astro` |
| Certificates | Competition/achievement and certification rows are hardcoded in `projects.astro` |
| Existing media | One profile image, 12 PDF files, favicon; no project screenshot files were found under `public/` |

### Specific cleanup items

1. `README.md` refers to Astro v4, while the lockfile pins Astro `6.4.7`.
2. The content collection schema in `src/content.config.ts` currently declares `title`, optional `description`, and `pubDate`. Some Markdown files also contain `tags` and `thumbnail` frontmatter, so the schema should be expanded during the blog transition.
3. Two blog frontmatter entries refer to `/images/projects/sigap-app.jpg` and `/images/projects/kasir-id.jpg`; those image files were not present in the uploaded `public/` directory.
4. In the competition section, two rows currently reference the same PDF path (`/certificates/Ahmad David Khasbiya.pdf`). Verify the correct source file for each record before migration.
5. The existing global `Layout.astro` includes the public navbar, dark-mode toggle, footer, Astro ClientRouter, and a mini CLI easter egg. Keep these features during the first refactor unless a separate design decision changes them.
6. The ZIP includes `.git` and generated `.astro` files. Future source sharing should omit `.git`, `.astro`, `node_modules`, and all `.env*` files.

## 3. Recommended Stack

| Responsibility | Choice | Reason |
|---|---|---|
| Existing frontend | Astro 6 | Keep the framework already in the repository |
| Styling | Tailwind CSS 4 | Keep the current styling setup |
| Language | TypeScript | Keep existing type-safe code |
| Database | Supabase PostgreSQL | Relational content and publication status |
| Authentication | Supabase Auth | Single-admin login and cookie-based SSR session |
| SSR integration | `@supabase/ssr` + `@supabase/supabase-js` | Official Supabase pattern for server-side cookie sessions |
| Hosting/runtime | Vercel + `@astrojs/vercel` | Keep the existing Vercel deployment target and enable server routes |
| Media storage | Supabase Storage | Store public portfolio images and certificate PDFs |
| Validation | Zod (or existing Astro-compatible validation) | Validate all server-side writes and uploaded metadata |
| Blog content | PostgreSQL `blog_posts` table storing Markdown | Make articles editable in the admin panel while retaining Markdown authoring |

Do not add a separate Express/Go backend for this portfolio. Astro server routes can act as the server-side layer for the current project's modest CMS needs.

## 4. Rendering and Deployment Strategy

### Recommended: static by default, server-render selected pages

- Add the official Vercel adapter.
- Keep Astro's default static output mode.
- Add `export const prerender = false` only to pages/routes that query current Supabase content or require authentication.
- Keep images, fonts, and other static assets served as static assets.

### Pages expected to use on-demand rendering

- `/` — dynamic profile and featured projects.
- `/about` — dynamic profile, education, experience, and skills.
- `/projects` and `/projects/[slug]` — dynamic published projects.
- `/certificates` — dynamic published certificates.
- `/blog` and `/blog/[slug]` — dynamic published blog content after blog migration.
- All `/admin/*` pages and all write endpoints.

The public pages must never render draft content. Admin pages and mutation endpoints must use private/no-store cache behavior. Public pages may use a short CDN cache only after verifying that it does not create stale content beyond the intended update window.

### Vercel adapter configuration direction

Install the Astro Vercel adapter and configure the serverless adapter. The exact adapter API and package compatibility must be checked against the installed Astro version at implementation time. Do not copy configuration from an older Astro major version without verification.

## 5. Proposed Application Structure

```text
src/
├── components/
│   ├── public/
│   │   ├── Navbar.astro
│   │   ├── Footer.astro
│   │   ├── ProjectCard.astro
│   │   ├── CertificateCard.astro
│   │   └── SkillGroup.astro
│   └── admin/
│       ├── AdminSidebar.astro
│       ├── AdminHeader.astro
│       ├── DataTable.astro
│       └── FormField.astro
├── layouts/
│   ├── Layout.astro
│   └── AdminLayout.astro
├── lib/
│   ├── supabase/
│   │   ├── server.ts
│   │   └── browser.ts       # only if client-side upload interaction needs it
│   ├── auth/
│   │   └── require-admin.ts
│   ├── repositories/
│   │   ├── projects.ts
│   │   ├── certificates.ts
│   │   ├── profile.ts
│   │   └── blog.ts
│   └── validation/
├── pages/
│   ├── index.astro
│   ├── about.astro
│   ├── projects.astro
│   ├── projects/[slug].astro
│   ├── certificates.astro
│   ├── blog/index.astro
│   ├── blog/[slug].astro
│   ├── admin/
│   │   ├── login.astro
│   │   ├── index.astro
│   │   ├── projects/index.astro
│   │   ├── projects/new.astro
│   │   ├── projects/[id]/edit.astro
│   │   ├── certificates/index.astro
│   │   ├── certificates/new.astro
│   │   ├── certificates/[id]/edit.astro
│   │   ├── blog/index.astro
│   │   ├── blog/new.astro
│   │   ├── blog/[id]/edit.astro
│   │   ├── profile.astro
│   │   ├── skills.astro
│   │   ├── experience.astro
│   │   └── settings.astro
│   └── api/
│       ├── auth/
│       ├── projects/
│       ├── certificates/
│       ├── profile/
│       └── blog/
└── styles/
    └── global.css
```

This is a target structure, not a requirement to create every file immediately. Preserve current pages and split components only when it makes maintenance easier.

## 6. Proposed Public Routes and Navigation

| Route | Purpose |
|---|---|
| `/` | Homepage: casual portrait on the right, introduction on the left, two featured projects, short About, skills, two latest articles, contact |
| `/about` | Full biography, education, experience, skills, development setup |
| `/projects` | Project showcase cards with real preview images and optional filters |
| `/projects/[slug]` | Project detail: overview, challenge, solution, features, stack, gallery, GitHub/demo links |
| `/certificates` | Certificate and achievement library |
| `/blog` | All published articles, search and category/tag filtering |
| `/blog/[slug]` | Blog article detail |
| `/#contact` | Contact section anchor on homepage |

The public navbar should be shared through `Layout.astro` and include Home, About, Projects, Certificates, Blog, and Contact on every public page. Contact points to `/#contact`. Keep admin navigation separate from the public navbar. Do not show an Admin, Login, Dashboard, or CMS link anywhere in the public website, footer, public profile, or public sitemap.

## 7. Proposed Admin Routes

### Private-area visibility requirement

The admin area belongs only to the website owner and must not be discoverable through the public website's interface. This is a strict product and security requirement:

- Do not include admin links in the public navbar, footer, homepage, public pages, public sitemap, or public-facing calls to action.
- Do not provide public admin registration or account creation. The owner account is created manually in Supabase Auth and explicitly allowlisted in `admin_users`.
- The login route may technically exist, but it is unlinked and unadvertised. A visitor who discovers or guesses the route must still be unable to enter the dashboard unless their authenticated user ID is present in `admin_users`.
- All dashboard pages, server actions, API routes, file uploads, and mutations must enforce owner authorization server-side. A hidden URL, obscure path, `robots.txt`, or `noindex` header is not an access-control mechanism.
- Add `noindex, nofollow, noarchive` metadata/headers to admin and login responses as a search-engine hygiene measure. This is supplementary only; authentication and authorization provide the actual protection.
- Use a separate admin layout and navigation that are rendered only after the owner has passed the server-side authorization check.
- Test access as (1) anonymous visitor, (2) authenticated non-owner, and (3) allowlisted owner. Only case (3) may access admin pages or perform mutations.

A conventional `/admin` route is acceptable even though it is unlinked. A custom or hard-to-guess path may be used as an additional layer of obscurity, but must never replace authentication and authorization.

| Route | Function |
|---|---|
| `/admin/login` | Admin sign-in |
| `/admin` | CMS overview and quick actions |
| `/admin/projects` | List, search, filter, and manage projects |
| `/admin/projects/new` | Add project and images |
| `/admin/projects/[id]/edit` | Edit project and gallery |
| `/admin/certificates` | Manage certificates |
| `/admin/certificates/new` | Upload certificate/PDF |
| `/admin/blog` | Manage articles |
| `/admin/blog/new` | Write a Markdown article |
| `/admin/profile` | Edit Hero and About content, portrait, contact details |
| `/admin/skills` | Add/edit/reorder skills |
| `/admin/experience` | Manage education and experience entries |
| `/admin/settings` | Social links and site metadata |

## 8. Proposed Database Model

Use UUID primary keys for content records. Add `created_at` and `updated_at` to editable tables. Prefer soft publication state (`draft` / `published`) instead of deleting published content accidentally.

### Tables

| Table | Important columns | Purpose |
|---|---|---|
| `admin_users` | `user_id` (FK to `auth.users.id`), `created_at` | Explicit allowlist of users permitted to administer the site |
| `site_profile` | `id`, `full_name`, `headline`, `hero_intro`, `availability_text`, `avatar_path`, `about_short`, `about_full`, `contact_heading`, `contact_description`, `email`, `whatsapp_url` | Single row for the editable global profile and homepage copy |
| `social_links` | `id`, `platform`, `url`, `display_order`, `is_visible` | GitHub, LinkedIn, Instagram and other public profile links |
| `education` | `id`, `institution`, `program`, `start_year`, `end_year`, `description`, `display_order`, `is_visible` | Education history |
| `experiences` | `id`, `role`, `organization`, `start_date`, `end_date`, `description`, `display_order`, `is_visible` | Organization, work, and relevant experience |
| `skills` | `id`, `name`, `category`, `icon_key`, `is_featured`, `display_order`, `is_visible` | Tech stack and category grouping |
| `projects` | `id`, `slug`, `title`, `short_description`, `description`, `year`, `category`, `cover_image_path`, `tech_stack` (text array), `github_url`, `live_url`, `is_featured`, `status`, `display_order`, `published_at` | Project listing and detail content |
| `project_images` | `id`, `project_id`, `image_path`, `alt_text`, `display_order` | Additional project screenshots |
| `certificates` | `id`, `title`, `issuer`, `category`, `issued_at`, `description`, `credential_url`, `file_path`, `preview_image_path`, `status`, `display_order` | Competition, certification, and training records |
| `blog_posts` | `id`, `slug`, `title`, `excerpt`, `content_markdown`, `tags` (text array), `thumbnail_path`, `status`, `published_at` | Blog content editable through CMS |
| `site_settings` | `id`, `site_title`, `site_description`, `default_og_image_path`, `updated_at` | Global SEO and website metadata |

### Relationship overview

```mermaid
erDiagram
  AUTH_USERS ||--o| ADMIN_USERS : allowed_as
  PROJECTS ||--o{ PROJECT_IMAGES : contains
  SITE_PROFILE ||--o{ SOCIAL_LINKS : exposes
  SITE_PROFILE ||--o{ EDUCATION : includes
  SITE_PROFILE ||--o{ EXPERIENCES : includes
  SITE_PROFILE ||--o{ SKILLS : highlights
```

`site_profile` is a singleton row; the `site_profile` relationships above are conceptual groupings. The CMS can manage these lists independently without requiring a profile foreign key on every row.

## 9. Media Storage Plan

Use Supabase Storage for content that belongs to the public portfolio. Proposed buckets:

| Bucket | Contents | Visibility |
|---|---|---|
| `portfolio-images` | Profile portrait, project cover/gallery, blog thumbnails, certificate preview images | Public read; admin-only writes |
| `portfolio-documents` | Public certificate PDFs | Public read; admin-only writes |

Suggested path conventions:

```text
portfolio-images/profile/avatar.webp
portfolio-images/projects/{project-id}/cover.webp
portfolio-images/projects/{project-id}/{image-id}.webp
portfolio-images/blog/{post-id}/thumbnail.webp
portfolio-images/certificates/{certificate-id}/preview.webp
portfolio-documents/certificates/{certificate-id}.pdf
```

Store the object path in PostgreSQL, not a manually copied public URL. Generate the public URL when rendering the page. Set allowed MIME types and maximum file size at the bucket level. Verify actual image dimensions and file type on upload.

Because these are intentionally public portfolio assets, public buckets are acceptable. Public bucket URLs are retrievable by anyone who knows the URL; do not store private documents or secrets there. Restrict upload, replace, move, and delete operations with Storage RLS policies for the admin user.

## 10. Authentication and Authorization

### Recommended first version

- Exactly one owner account for the first release.
- Email + password sign-in through Supabase Auth.
- The admin area is unlinked from all public pages and is not advertised to visitors.
- Only the owner Auth UUID manually allowlisted in `admin_users` may access the dashboard; being logged in alone is not sufficient.
- Create the initial owner account manually in the Supabase dashboard.
- Disable public sign-up after creating the owner account.
- Do not build an admin registration or public account-recovery flow that can grant dashboard access; password recovery must remain tied to the owner's verified email.
- Add that Auth user's UUID to `admin_users` through a controlled database migration/manual admin process.
- Do not add an admin registration page.
- Protect every `/admin/*` route and every write endpoint on the server. The login page may be reachable without a session, but all dashboard pages and actions require the allowlisted owner identity.

### Server-side session

Use `@supabase/ssr` to store and refresh the session through secure cookies. Verify the identity on the server (`getClaims()` or `getUser()` as appropriate) and confirm the user is present in `admin_users`. Do not use `getSession()` alone as the authorization check.

### RLS principles

- Enable RLS on every content table.
- Anonymous visitors can `SELECT` only published/visible public content.
- Only the verified, allowlisted owner can insert, update, delete, upload files, and manage drafts; an authenticated non-owner must have no admin privileges.
- No unauthenticated writes.
- `admin_users` cannot be modified through normal public client requests.
- Storage writes are admin-only; public read is allowed only for the intentionally public asset buckets.
- Never put the Supabase secret/service-role key in browser code. Prefer user-session JWT + RLS for this single-admin CMS.

## 11. Blog Migration

The current blog uses eight Markdown files and Astro Content Collections with static paths. To satisfy the requirement that content can be updated in the dashboard:

1. Keep the eight Markdown files unchanged during the first visual redesign.
2. Build `blog_posts` table and a Markdown editor in the admin phase.
3. Migrate the existing eight articles into the table, preserving title, description/excerpt, publish date, tags where present, and Markdown body.
4. Render Markdown on the server and sanitize generated HTML before output.
5. Update `/blog` and `/blog/[slug]` to query published database records.
6. After verifying the migration, remove the Markdown collection only when no longer needed.

Do not delete the original Markdown files until migrated content has been compared and the production blog has passed review.

## 12. Data Migration Checklist

| Existing data | Destination | Notes |
|---|---|---|
| Home intro and featured projects | `site_profile`, `projects` | Merge duplicate project definitions into one canonical project record |
| About biography | `site_profile` | Keep short and full versions separate |
| About education | `education` | Confirm institution/program wording before publishing |
| About experience | `experiences` | Move current INTRIVIA entry; allow additional entries |
| About technology list | `skills` | Normalize categories and avoid listing tools as programming languages |
| 14 project table rows | `projects` | Verify year, description, links, and publication status |
| Project images | `portfolio-images` | No project screenshots found in uploaded `public/`; collect real screenshots before publishing cards |
| Certificate rows and 12 PDF files | `certificates`, `portfolio-documents` | Reconcile reused PDF references before assigning files |
| 8 blog Markdown files | `blog_posts` | Preserve Markdown body and publication dates |
| Email/social links | `site_profile`, `social_links` | Verify every link and visibility |
| Existing portrait | `portfolio-images` | Reuse existing `/avatar/Ahmad David Khasbiya.png` as initial upload |

## 13. Environment Variables

Use `.env.local` locally and Vercel Environment Variables in production. Example names:

```env
PUBLIC_SUPABASE_URL=
PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

These values are project configuration, not passwords. The publishable key is safe to expose only when RLS is correctly enabled and configured. Do not create or expose a `SUPABASE_SERVICE_ROLE_KEY` in frontend code. If a future privileged server-only operation truly requires a secret key, document and isolate that requirement; it is not needed for the planned single-admin CRUD design.

## 14. Implementation Phases

### Phase 0 — Repository safety

- Create a new Git branch before editing.
- Confirm the current live Vercel deployment and build command.
- Keep a backup of current assets and content.
- Remove generated files from shared archives; do not share `.env*`.

### Phase 1 — Dependencies and server runtime

- Add the compatible Vercel adapter.
- Add `@supabase/supabase-js` and `@supabase/ssr`.
- Configure server rendering only for routes that need database/session access.
- Verify local build and Vercel preview deployment before adding CMS features.

### Phase 2 — Supabase foundation

- Create Supabase project.
- Add SQL migrations for tables, indexes, constraints, and RLS policies.
- Create the storage buckets and policies.
- Create the first admin user and allowlist record.
- Add local and Vercel environment variables.

### Phase 3 — Authentication and Admin shell

- Build `/admin/login`.
- Add SSR Supabase client helper.
- Add `requireAdmin()` server helper.
- Protect all admin routes and write endpoints.
- Build separate admin layout/sidebar.

### Phase 4 — Core CMS

- CRUD Projects, including cover and multiple screenshot uploads.
- CRUD Certificates, including PDF uploads.
- Edit Profile, About, Education, Experience, Skills, Social Links, and Site Settings.
- Add draft/published status and display ordering.

### Phase 5 — Public website integration

- Connect Home and About to Supabase content.
- Build project cards with real visual previews.
- Add `/projects/[slug]` detail pages and screenshot gallery.
- Create a dedicated `/certificates` page.
- Update shared navbar on all public pages.
- Keep the current visual identity and add the approved redesign.

### Phase 6 — Blog CMS

- Add Markdown editor.
- Migrate and verify eight existing posts.
- Connect public Blog pages to the database.
- Add search, tags/categories, and publication controls.

### Phase 7 — Quality and launch

- Test desktop/mobile and light/dark modes.
- Test all CRUD actions and uploaded media.
- Test authorization as anonymous, authenticated non-admin, and admin.
- Test draft visibility and published content.
- Check SEO titles/descriptions, OG image, sitemap, broken links, image loading, and accessibility.
- Run `npm run build` and verify Vercel production deployment.

## 15. Acceptance Criteria

The CMS release is considered ready when:

- No public page or navigation element reveals or links to the admin area.
- An unauthenticated visitor cannot access admin dashboard pages or write endpoints.
- An authenticated non-owner is denied access to every admin dashboard page and mutation.
- Only the owner's allowlisted Auth UUID can create, edit, publish, unpublish, upload, and delete content.
- Admin/login routes are marked `noindex` as a supplementary search-engine hygiene measure, not as a security control.
- A newly published project appears on Projects and can be selected as Featured on Home without a code edit.
- Every published project card has a real cover image; project details support multiple screenshots.
- Certificates can be uploaded as PDF and appear on the public Certificates page.
- Profile photo, biography, skills, education, experience, and social links can be changed from Admin.
- Blog posts can be created and edited from Admin after migration; draft posts stay hidden from visitors.
- Every public page uses the shared public navbar; the admin dashboard uses its own sidebar.
- Dark/light mode and existing mini CLI easter egg continue to work unless intentionally redesigned.
- The production build and Vercel deployment succeed.

## 16. Official Documentation References

- Astro on-demand rendering: https://v6.docs.astro.build/en/guides/on-demand-rendering/
- Supabase Auth quickstart for Astro: https://supabase.com/docs/guides/auth/quickstarts/astrojs
- Supabase SSR client setup: https://supabase.com/docs/guides/auth/server-side/creating-a-client
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase Storage bucket types: https://supabase.com/docs/guides/storage/buckets/fundamentals
- Vercel Astro integration: https://vercel.com/docs/frameworks/frontend/astro

---

**Recommended next implementation step:** create a dedicated Git branch, then implement the Vercel adapter + Supabase SSR foundation and verify a successful preview deployment before building the admin dashboard.
