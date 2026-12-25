import type { AstroCookies } from 'astro';
import { createSupabaseServerClient } from '../supabase/server';
import { measurePerformance, startPerformanceTimer } from '../performance';

export interface PublicCertificate {
	title: string;
	issuer: string;
	year: string;
	category: 'competition' | 'certification';
	pdfUrl: string;
	description: string | null;
}

interface DbCertificateRow {
	title: string;
	issuer: string;
	year: string;
	category: 'competition' | 'certification';
	pdf_path: string;
	description: string | null;
}

const SIGNED_URL_TTL_SECONDS = 300;

async function signedCertificatePdfUrls(
	supabase: ReturnType<typeof createSupabaseServerClient>,
	paths: string[],
): Promise<Map<string, string>> {
	const uniquePaths = [...new Set(paths.filter((path) => Boolean(path) && !path.startsWith('/')))];
	if (uniquePaths.length === 0) return new Map();

	try {
		const { data, error } = await supabase.storage
			.from('certificates-private')
			.createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);
		if (error || !data) return new Map();

		return new Map(
			data.flatMap((item) => item.path && item.signedUrl && !item.error
				? [[item.path, item.signedUrl] as [string, string]]
				: []),
		);
	} catch {
		return new Map();
	}
}

function isSupabaseConfigured(): boolean {
	return Boolean(
		import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
	);
}

/**
 * Returns null when Supabase is not configured (allowing static fallback in development).
 * Returns PublicCertificate[] (possibly empty) when Supabase is configured.
 * Never falls back to static data on runtime query errors.
 */
export async function getPublishedCertificates(
	request: Request,
	cookies: AstroCookies,
): Promise<PublicCertificate[] | null> {
	if (!isSupabaseConfigured()) {
		return null;
	}

	const repositoryTimer = startPerformanceTimer('certificates.repository');
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await measurePerformance('certificates.query', () => supabase
			.from('certificates')
			.select('title, issuer, year, category, pdf_path, description')
			.eq('status', 'published')
			.order('year', { ascending: false })
			.order('created_at', { ascending: false }));

		if (error || !data) {
			return [];
		}

		const rows = data as DbCertificateRow[];
		const privatePaths = rows.map((row) => row.pdf_path);
		const signedUrlMap = await measurePerformance(
			'certificates.signed_urls',
			() => signedCertificatePdfUrls(supabase, privatePaths),
			() => ({ pdf_count: new Set(privatePaths.filter((path) => Boolean(path) && !path.startsWith('/'))).size }),
		);

		return rows.map((row) => ({
			title: row.title,
			issuer: row.issuer,
			year: row.year,
			category: row.category,
			pdfUrl: row.pdf_path.startsWith('/') ? row.pdf_path : signedUrlMap.get(row.pdf_path) ?? '',
			description: row.description,
		}));
	} catch {
		return [];
	} finally {
		repositoryTimer();
	}
}
