# Design System — David's Portfolio

**Status:** Draft design specification for the existing portfolio codebase  
**Approach:** Incremental redesign; preserve the existing Astro + Tailwind CSS + TypeScript project.

## 1. Design direction

**Minimalist Editorial Developer Portfolio**

The visual identity should remain clean, calm, readable, and professional. Keep neutral zinc surfaces, indigo accents, Inter typography, generous whitespace, and restrained interactions. Avoid excessive gradients, glassmorphism, decorative blobs, heavy shadows, and unnecessary animation.

## 2. Existing implementation to preserve

- Astro 6 + Tailwind CSS 4 + TypeScript.
- `src/layouts/Layout.astro` as the shared public layout.
- Inter font loaded in `Layout.astro`.
- Existing light/dark theme class strategy (`.dark`).
- Existing zinc + indigo color direction.
- Astro Content Collections / Markdown blog.
- Existing global footer and theme toggle, subject to refinement.

Do not rewrite the project or replace Astro solely for the redesign.

## 3. Color tokens

### Light mode

| Token | Value | Usage |
|---|---|---|
| `--color-background` | `#FAFAFA` | Main page background (zinc-50) |
| `--color-surface` | `#FFFFFF` | Cards, dropdowns, panels |
| `--color-surface-muted` | `#F4F4F5` | Muted surfaces (zinc-100) |
| `--color-text` | `#18181B` | Main text (zinc-900) |
| `--color-text-secondary` | `#52525B` | Paragraphs (zinc-600) |
| `--color-text-muted` | `#A1A1AA` | Captions / metadata (zinc-400) |
| `--color-border` | `#E4E4E7` | Borders / dividers (zinc-200) |
| `--color-accent` | `#4F46E5` | Primary accent (indigo-600) |
| `--color-accent-hover` | `#4338CA` | Accent hover (indigo-700) |

### Dark mode

| Token | Value | Usage |
|---|---|---|
| `--color-background` | `#09090B` | Main page background (zinc-950) |
| `--color-surface` | `#18181B` | Cards / panels (zinc-900) |
| `--color-surface-muted` | `#27272A` | Muted surfaces (zinc-800) |
| `--color-text` | `#F4F4F5` | Main text (zinc-100) |
| `--color-text-secondary` | `#A1A1AA` | Paragraphs (zinc-400) |
| `--color-text-muted` | `#71717A` | Captions / metadata (zinc-500) |
| `--color-border` | `#27272A` | Borders / dividers (zinc-800) |
| `--color-accent` | `#818CF8` | Primary accent (indigo-400) |
| `--color-accent-hover` | `#A5B4FC` | Accent hover (indigo-300) |

Use indigo sparingly for active navigation, links, primary buttons, focus indicators, and meaningful highlights. Do not color every icon or heading indigo.

## 4. Typography

- Font family: Inter (existing implementation).
- Body: 14–16 px, weight 400, line-height 1.6–1.75.
- Hero heading: 48–56 px desktop; about 36 px mobile, weight 700, tight line-height.
- Page heading: 36–40 px desktop; 30 px mobile, weight 700.
- Section heading: 26–30 px desktop; 22–24 px mobile, weight 600–700.
- Card title: 18–20 px, weight 600.
- Metadata / captions: 12–13 px, weight 400–500.
- Eyebrow labels: 11–12 px, weight 600, uppercase, letter spacing around 0.08em.

Avoid using very small text for essential content. Metadata may be small, but descriptions should remain comfortably readable.

## 5. Layout and spacing

- Preserve a centered content container based on the existing `max-w-5xl` layout initially.
- Desktop horizontal gutters: 24 px; mobile gutters: 16–20 px.
- Main section spacing: 80–96 px desktop; 56–72 px mobile.
- Card internal padding: 20–24 px desktop; 16–20 px mobile.
- Grid gaps: 20–24 px desktop; 16 px mobile.
- Keep consistent alignment between section headings, grids, and body content.
- Do not force every section into a card; use open whitespace where it improves hierarchy.

## 6. Shape, borders, and elevation

| Component | Radius | Treatment |
|---|---:|---|
| Small button / input | 8–10 px | Subtle border |
| Project / content card | 12–16 px | 1 px neutral border |
| Profile image | 14–18 px | Rectangular portrait |
| Badge | Full pill | Muted background |
| Large modal / panel | 16–20 px | Border + restrained shadow |

Prefer borders over prominent shadows. Hover effects should be subtle: slight border/accent change or muted surface change. Avoid large scale transforms.

## 7. Image rules

- Homepage profile portrait: 4:5 ratio, casual portrait, displayed on the right side of the hero on desktop.
- Project preview thumbnails: 16:10 ratio, use actual application screenshots.
- Project detail gallery: preserve the screenshot's natural dimensions where practical; support multiple images per project.
- Blog thumbnail: 16:9 if a thumbnail is available.
- Certificate images / PDFs: preserve legibility; do not crop certificate content.
- Provide meaningful `alt` text and sensible image loading behavior.

## 8. Public navigation

Use one shared public navbar through `Layout.astro` on every public page.

Menu order:

1. Home
2. About
3. Projects
4. Certificates
5. Blog
6. Contact

Requirements:

- Consistent logo, spacing, typography, and theme toggle across public pages.
- Indicate the active page clearly but subtly.
- Mobile layout must collapse cleanly to a menu button / mobile navigation.
- Contact may link to the homepage contact section (`/#contact`) until a standalone contact page is justified.
- Admin routes use a separate admin navigation / sidebar; do not reuse the public navbar there.

## 9. Component patterns

### Buttons

- Primary: indigo fill, white text, clear hover and focus state.
- Secondary: transparent or surface fill with neutral border.
- Text link: no filled container; underline or subtle color change on hover.
- Include visible keyboard focus styles.

### Cards

- Neutral surface and 1 px border.
- Consistent padding and alignment.
- Avoid excessive information density.
- Hover should communicate clickability without being distracting.

### Badges

- Use muted neutral background for most tags.
- Use accent only when the status or category needs emphasis.
- Tech stack tags should remain compact and consistent.

### Forms

- Clear label above each field.
- Consistent height, radius, border, and focus ring.
- Show validation and error messages next to the relevant field.
- Ensure keyboard navigation and sufficient contrast.

## 10. Responsive behavior

- Desktop: two-column hero (text left, portrait right); project cards use two columns in the initial homepage feature area.
- Tablet: reduce horizontal gaps and heading sizes; keep content readable.
- Mobile: stack hero text and portrait vertically; cards and category groups become one column where appropriate.
- Navbar must never overflow horizontally.
- Images should use responsive sizing and maintain their intended aspect ratio.
- Avoid horizontal scrolling at all supported widths.

## 11. Motion and accessibility

- Keep transitions around 150–250 ms for color, border, and opacity changes.
- Avoid scroll-jacking, excessive parallax, and animation that delays content.
- Respect `prefers-reduced-motion`.
- Use semantic landmarks and heading order.
- Provide keyboard-accessible navigation, buttons, forms, and dialogs.
- Keep visible focus indicators.
- Verify text and interactive element contrast in both themes.
- Do not use color alone to communicate status.

## 12. Homepage section mapping

1. Hero — casual portrait right, introduction left, primary project CTA and contact CTA.
2. Featured Projects — two manually selected projects, each with a real screenshot preview.
3. About Me — concise biography and education / interest highlights; full information remains on About page.
4. Tech Stack — grouped technology categories; no self-assessed percentage bars.
5. Latest Writing — two latest articles sourced from the existing Markdown blog collection.
6. Contact — concise CTA and verified contact / social links.

## 13. Implementation notes for the existing codebase

- Start by centralizing tokens and shared layout styles in `src/styles/global.css`.
- Keep `Layout.astro` as the shared public shell; refine its navbar and footer once, not page by page.
- Avoid a broad class-name rewrite in every page before the design tokens and reusable components are agreed.
- Keep existing blog collection and routes working.
- Add Certificates navigation and route as part of the public page work.
- Keep admin UI separate from the public visual shell.
- Do not add Supabase until the public UI direction and content model have been finalized.

## 14. Acceptance checklist

- [ ] Light and dark modes use consistent tokens on every public page.
- [ ] Shared navbar appears on all public pages and has an active state.
- [ ] Mobile navigation works without horizontal overflow.
- [ ] Typography scale and section spacing are consistent.
- [ ] Cards, badges, buttons, and forms use consistent shapes and states.
- [ ] Project and portrait image ratios are respected.
- [ ] Reduced-motion preference and keyboard focus are supported.
- [ ] Existing blog pages and theme toggle continue to work.
