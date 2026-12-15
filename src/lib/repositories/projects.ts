import type { AstroCookies } from 'astro';
import { createSupabaseServerClient } from '../supabase/server';
import { projects as staticProjects, type ProjectItem } from '../../data/projects';

export interface PublicProject {
	title: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	linkLabel: string;
	href: string;
	external: boolean;
	featuredDescription?: string;
}

interface DbProjectRow {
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
				'title, year, category, stack, link_label, href, external, featured_description, featured_href, featured_stack',
			)
			.eq('status', 'published')
			.order('year', { ascending: false })
			.order('created_at', { ascending: false });

		if (error || !data) {
			return [];
		}

		return (data as DbProjectRow[]).map((row) => ({
			title: row.title,
			year: row.year,
			category: row.category,
			stack: row.stack ?? [],
			linkLabel: row.link_label,
			href: row.href,
			external: row.external,
			featuredDescription: row.featured_description ?? undefined,
		}));
	} catch {
		return [];
	}
}

export async function getFeaturedPublishedProjects(
	request: Request,
	cookies: AstroCookies,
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
			}));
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
			.limit(2);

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
