import type { AstroCookies } from 'astro';
import { createSupabaseServerClient } from '../supabase/server';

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

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('certificates')
			.select('title, issuer, year, category, pdf_path, description')
			.eq('status', 'published')
			.order('year', { ascending: false })
			.order('created_at', { ascending: false });

		if (error || !data) {
			return [];
		}

		const rows = data as DbCertificateRow[];
		return await Promise.all(
			rows.map(async (row) => {
				let pdfUrl = row.pdf_path;
				if (!row.pdf_path.startsWith('/')) {
					const { data: signed } = await supabase.storage
						.from('certificates-private')
						.createSignedUrl(row.pdf_path, 300);
					pdfUrl = signed?.signedUrl ?? '';
				}

				return {
					title: row.title,
					issuer: row.issuer,
					year: row.year,
					category: row.category,
					pdfUrl,
					description: row.description,
				};
			}),
		);
	} catch {
		return [];
	}
}
