import type { AstroCookies } from 'astro';
import { getCollection } from 'astro:content';
import { createSupabaseServerClient } from '../supabase/server';
import { renderSafeMarkdown } from '../markdown';

export interface PublicBlogSummary {
	slug: string;
	title: string;
	description: string;
	tags: string[];
	thumbnail: string | null;
	pubDate: Date;
}

export interface PublicBlogDetail extends PublicBlogSummary {
	htmlContent: string;
}

interface DbBlogRow {
	slug: string;
	title: string;
	description: string;
	content: string;
	tags: string[];
	thumbnail_path: string | null;
	published_at: string | null;
	created_at: string;
}

function isSupabaseConfigured(): boolean {
	return Boolean(
		import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
	);
}

export async function getPublishedBlogPosts(
	request: Request,
	cookies: AstroCookies,
): Promise<PublicBlogSummary[]> {
	if (!isSupabaseConfigured()) {
		const entries = await getCollection('blog');
		return entries
			.map((entry) => ({
				slug: entry.id,
				title: entry.data.title,
				description: entry.data.description ?? '',
				tags: entry.data.tags ?? [],
				thumbnail: entry.data.thumbnail ?? null,
				pubDate: entry.data.pubDate,
			}))
			.sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('blog_posts')
			.select('slug, title, description, tags, thumbnail_path, published_at, created_at')
			.eq('status', 'published')
			.order('published_at', { ascending: false, nullsFirst: false })
			.order('created_at', { ascending: false });

		if (error || !data) {
			return [];
		}

		return (data as DbBlogRow[]).map((row) => ({
			slug: row.slug,
			title: row.title,
			description: row.description,
			tags: row.tags ?? [],
			thumbnail: row.thumbnail_path,
			pubDate: new Date(row.published_at ?? row.created_at),
		}));
	} catch {
		return [];
	}
}

export async function getPublishedBlogPostBySlug(
	request: Request,
	cookies: AstroCookies,
	slug: string,
): Promise<PublicBlogDetail | null> {
	if (!isSupabaseConfigured()) {
		const entries = await getCollection('blog');
		const entry = entries.find((item) => item.id === slug);
		if (!entry) return null;

		return {
			slug: entry.id,
			title: entry.data.title,
			description: entry.data.description ?? '',
			tags: entry.data.tags ?? [],
			thumbnail: entry.data.thumbnail ?? null,
			pubDate: entry.data.pubDate,
			htmlContent: renderSafeMarkdown(entry.body ?? ''),
		};
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('blog_posts')
			.select('slug, title, description, content, tags, thumbnail_path, published_at, created_at')
			.eq('slug', slug)
			.eq('status', 'published')
			.maybeSingle();

		if (error || !data) {
			return null;
		}

		const row = data as DbBlogRow;
		return {
			slug: row.slug,
			title: row.title,
			description: row.description,
			tags: row.tags ?? [],
			thumbnail: row.thumbnail_path,
			pubDate: new Date(row.published_at ?? row.created_at),
			htmlContent: renderSafeMarkdown(row.content),
		};
	} catch {
		return null;
	}
}
