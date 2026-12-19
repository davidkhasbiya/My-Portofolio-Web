import type { AstroCookies } from 'astro';
import { createSupabaseServerClient } from '../supabase/server';
import type { HomeProfileInput, HomeProfileRecord } from '../validation/home';

export type PublicHome = Omit<
	HomeProfileRecord,
	'id' | 'singleton_key' | 'status' | 'created_at' | 'updated_at'
>;

export interface HomeRepositoryResult<T> {
	data: T | null;
	error: Error | null;
}

const HOME_FIELDS = 'id, singleton_key, hero_status_label, hero_introduction, hero_primary_cta_label, hero_primary_cta_href, hero_secondary_cta_label, hero_secondary_cta_href, featured_projects_limit, latest_articles_limit, status, created_at, updated_at';
const PUBLIC_HOME_FIELDS = 'hero_status_label, hero_introduction, hero_primary_cta_label, hero_primary_cta_href, hero_secondary_cta_label, hero_secondary_cta_href, featured_projects_limit, latest_articles_limit';

function configured(): boolean {
	return Boolean(import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}

export async function getPublishedHome(
	request: Request,
	cookies: AstroCookies,
): Promise<HomeRepositoryResult<PublicHome>> {
	if (!configured()) return { data: null, error: new Error('Supabase Home CMS belum terkonfigurasi.') };
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('home_profiles')
			.select(PUBLIC_HOME_FIELDS)
			.eq('singleton_key', 'default')
			.eq('status', 'published')
			.maybeSingle();
		if (error) return { data: null, error: new Error('Gagal mengambil Home profile.') };
		return { data: data ? (data as PublicHome) : null, error: null };
	} catch {
		return { data: null, error: new Error('Gagal mengambil Home profile.') };
	}
}

export async function getAdminHome(
	request: Request,
	cookies: AstroCookies,
): Promise<HomeRepositoryResult<HomeProfileRecord>> {
	if (!configured()) return { data: null, error: new Error('Supabase Home CMS belum terkonfigurasi.') };
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('home_profiles')
			.select(HOME_FIELDS)
			.eq('singleton_key', 'default')
			.maybeSingle();
		if (error) return { data: null, error: new Error('Gagal mengambil Home profile.') };
		return { data: data ? (data as HomeProfileRecord) : null, error: null };
	} catch {
		return { data: null, error: new Error('Gagal mengambil Home profile.') };
	}
}

export async function updateHomeProfile(
	request: Request,
	cookies: AstroCookies,
	validatedInput: HomeProfileInput,
) {
	if (!configured()) {
		return { data: null, error: new Error('Supabase Home CMS belum terkonfigurasi.') };
	}
	const supabase = createSupabaseServerClient(request, cookies);
	const { data, error } = await supabase
		.from('home_profiles')
		.update(validatedInput)
		.eq('singleton_key', 'default')
		.select(HOME_FIELDS)
		.maybeSingle();

	if (!error && !data) {
		return { data: null, error: new Error('Home profile singleton tidak ditemukan.') };
	}
	return {
		data: data as HomeProfileRecord | null,
		error: error ? new Error('Gagal memperbarui Home profile.') : null,
	};
}
