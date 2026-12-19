import type { AstroCookies } from 'astro';
import { createSupabaseServerClient } from '../supabase/server';
import { projects as staticProjects, type ProjectItem } from '../../data/projects';

export interface PublicProject {
	slug?: string;
	title: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	linkLabel: string;
	href: string;
	external: boolean;
	featuredDescription?: string;
	previewImageUrl?: string | null;
}

export interface PublicProjectImage {
	id: string;
	altText: string;
	publicUrl: string;
}

export interface PublicProjectDetail extends PublicProject {
	slug: string;
	overview: string | null;
	problem: string | null;
	solution: string | null;
	features: string[];
	githubUrl: string | null;
	liveDemoUrl: string | null;
	previewImageUrl: string | null;
	gallery: PublicProjectImage[];
}

async function signedPortfolioImageUrl(supabase: ReturnType<typeof createSupabaseServerClient>, path: string | null | undefined): Promise<string | null> {
	if (!path) return null;
	const { data, error } = await supabase.storage.from('portfolio-media').createSignedUrl(path, 600);
	return error ? null : data.signedUrl;
}

interface DbProjectRow {
	id?: string;
	slug?: string;
	title: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	link_label: string;
	href: string;
	external: boolean;
	featured_description: string | null;
	featured_href: string | null;
	featured_stack: string[] | null;
	preview_image_path?: string | null;
	overview?: string | null;
	problem?: string | null;
	solution?: string | null;
	features?: string[] | null;
	github_url?: string | null;
	live_demo_url?: string | null;
}

interface DbProjectImageRow {
	id: string;
	storage_path: string;
	alt_text: string;
	sort_order: number;
}

function isSupabaseConfigured(): boolean {
	return Boolean(
		import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
	);
}

function mapStaticToPublic(item: ProjectItem): PublicProject {
	return {
		title: item.title,
		year: item.year,
		category: item.category,
		stack: item.stack,
		linkLabel: item.linkLabel,
		href: item.href,
		external: item.external,
		featuredDescription: item.featuredDescription,
	};
}

export async function getPublishedProjects(
	request: Request,
	cookies: AstroCookies,
): Promise<PublicProject[]> {
	if (!isSupabaseConfigured()) {
		return staticProjects.map(mapStaticToPublic);
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('projects')
			.select(
				'slug, title, year, category, stack, link_label, href, external, featured_description, featured_href, featured_stack, preview_image_path',
			)
			.eq('status', 'published')
			.order('year', { ascending: false })
			.order('created_at', { ascending: false });

		if (error || !data) {
			return [];
		}

		return await Promise.all((data as DbProjectRow[]).map(async (row) => ({
			slug: row.slug,
			title: row.title,
			year: row.year,
			category: row.category,
			stack: row.stack ?? [],
			linkLabel: row.link_label,
			href: row.href,
			external: row.external,
			featuredDescription: row.featured_description ?? undefined,
			previewImageUrl: await signedPortfolioImageUrl(supabase, row.preview_image_path),
		})));
	} catch {
		return [];
	}
}

export async function getFeaturedPublishedProjects(
	request: Request,
	cookies: AstroCookies,
	limit = 2,
): Promise<
	Array<{
		title: string;
		year: string;
		description: string;
		stack: string[];
		href: string;
		external: boolean;
	}>
> {
	if (!isSupabaseConfigured()) {
		return staticProjects
			.filter((project) => project.featured)
			.sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
			.map((project) => ({
				title: project.title,
				year: project.year,
				description: project.featuredDescription ?? '',
				stack: project.featuredStack ?? project.stack,
				href: project.featuredHref ?? project.href,
					external: project.external,
				}))
			.slice(0, limit);
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('projects')
			.select('title, year, stack, href, external, featured_description, featured_href, featured_stack')
			.eq('status', 'published')
			.eq('featured', true)
			.order('featured_order', { ascending: true, nullsFirst: false })
			.order('year', { ascending: false })
			.limit(limit);

		if (error || !data) {
			return [];
		}

		return (data as DbProjectRow[]).map((row) => ({
			title: row.title,
			year: row.year,
			description: row.featured_description ?? '',
			stack: row.featured_stack ?? row.stack ?? [],
			href: row.featured_href ?? row.href,
			external: row.external,
		}));
	} catch {
		return [];
	}
}

export async function getPublishedProjectBySlug(
	request: Request,
	cookies: AstroCookies,
	slug: string,
): Promise<PublicProjectDetail | null> {
	if (!slug || !isSupabaseConfigured()) {
		return null;
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('projects')
			.select(
				'id, slug, title, year, category, stack, link_label, href, external, featured_description, overview, problem, solution, features, preview_image_path, github_url, live_demo_url',
			)
			.eq('slug', slug)
			.eq('status', 'published')
			.maybeSingle();

		if (error || !data) {
			return null;
		}

		const row = data as DbProjectRow & { id: string; slug: string };
		const previewImageUrl = await signedPortfolioImageUrl(supabase, row.preview_image_path);

		const { data: imageRows } = await supabase
			.from('project_images')
			.select('id, storage_path, alt_text, sort_order')
			.eq('project_id', row.id)
			.order('sort_order', { ascending: true })
			.order('created_at', { ascending: true });

		const gallery: PublicProjectImage[] = Array.isArray(imageRows)
			? (await Promise.all((imageRows as DbProjectImageRow[]).map(async (img) => ({
				id: img.id,
				altText: img.alt_text ?? '',
				publicUrl: await signedPortfolioImageUrl(supabase, img.storage_path),
			})))).filter((img): img is { id: string; altText: string; publicUrl: string } => Boolean(img.publicUrl))
			: [];

		return {
			slug: row.slug,
			title: row.title,
			year: row.year,
			category: row.category,
			stack: row.stack ?? [],
			linkLabel: row.link_label,
			href: row.href,
			external: row.external,
			featuredDescription: row.featured_description ?? undefined,
			overview: row.overview ?? null,
			problem: row.problem ?? null,
			solution: row.solution ?? null,
			features: Array.isArray(row.features) ? row.features : [],
			githubUrl: row.github_url ?? null,
			liveDemoUrl: row.live_demo_url ?? null,
			previewImageUrl,
			gallery,
		};
	} catch {
		return null;
	}
}
