export type HomeStatus = 'draft' | 'published';

export interface HomeProfileRecord {
	id: string;
	singleton_key: 'default';
	hero_status_label: string;
	hero_introduction: string;
	hero_primary_cta_label: string;
	hero_primary_cta_href: string;
	hero_secondary_cta_label: string;
	hero_secondary_cta_href: string;
	featured_projects_limit: number;
	latest_articles_limit: number;
	status: HomeStatus;
	created_at: string;
	updated_at: string;
}

export type HomeProfileInput = Omit<
	HomeProfileRecord,
	'id' | 'singleton_key' | 'created_at' | 'updated_at'
>;

const ALLOWED_FIELDS = new Set([
	'hero_status_label',
	'hero_introduction',
	'hero_primary_cta_label',
	'hero_primary_cta_href',
	'hero_secondary_cta_label',
	'hero_secondary_cta_href',
	'featured_projects_limit',
	'latest_articles_limit',
	'status',
]);

const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/i;

function text(body: Record<string, unknown>, field: string, label: string, max: number): string {
	const value = typeof body[field] === 'string' ? body[field].trim() : '';
	if (!value) throw new Error(`${label} wajib diisi.`);
	if (value.length > max) throw new Error(`${label} maksimal ${max} karakter.`);
	if (HTML_TAG_REGEX.test(value)) throw new Error(`${label} tidak boleh berisi HTML mentah.`);
	return value;
}

function ctaHref(body: Record<string, unknown>, field: string, label: string): string {
	const value = typeof body[field] === 'string' ? body[field].trim() : '';
	if (!value) throw new Error(`${label} wajib diisi.`);
	if (value.length > 2048) throw new Error(`${label} maksimal 2048 karakter.`);

	if (value.startsWith('/')) {
		if (
			value.startsWith('//') ||
			value.includes('\\') ||
			/[\u0000-\u001f\u007f]/.test(value) ||
			/^\/\s*(?:javascript|data)\s*:/i.test(value)
		) {
			throw new Error(`${label} harus berupa internal path yang valid.`);
		}
		return value;
	}

	try {
		const url = new URL(value);
		if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
			throw new Error();
		}
		return url.toString();
	} catch {
		throw new Error(`${label} harus berupa internal path atau URL HTTP/HTTPS yang valid.`);
	}
}

function limit(body: Record<string, unknown>, field: string, label: string): number {
	const value = body[field];
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > 6) {
		throw new Error(`${label} harus berupa integer antara 1 dan 6.`);
	}
	return value;
}

export function validateHomePayload(raw: unknown):
	| { ok: true; data: HomeProfileInput }
	| { ok: false; errors: Record<string, string> } {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
		return { ok: false, errors: { _form: 'Payload tidak valid.' } };
	}

	const body = raw as Record<string, unknown>;
	const errors: Record<string, string> = {};
	for (const field of Object.keys(body)) {
		if (!ALLOWED_FIELDS.has(field)) errors[field] = 'Field tidak diizinkan.';
	}

	const run = <T>(field: string, callback: () => T): T | undefined => {
		try {
			return callback();
		} catch (error) {
			errors[field] = error instanceof Error ? error.message : 'Nilai tidak valid.';
			return undefined;
		}
	};

	const hero_status_label = run('hero_status_label', () => text(body, 'hero_status_label', 'Status label Hero', 160));
	const hero_introduction = run('hero_introduction', () => text(body, 'hero_introduction', 'Introduction Hero', 2000));
	const hero_primary_cta_label = run('hero_primary_cta_label', () => text(body, 'hero_primary_cta_label', 'Label CTA utama', 100));
	const hero_primary_cta_href = run('hero_primary_cta_href', () => ctaHref(body, 'hero_primary_cta_href', 'Tujuan CTA utama'));
	const hero_secondary_cta_label = run('hero_secondary_cta_label', () => text(body, 'hero_secondary_cta_label', 'Label CTA sekunder', 100));
	const hero_secondary_cta_href = run('hero_secondary_cta_href', () => ctaHref(body, 'hero_secondary_cta_href', 'Tujuan CTA sekunder'));
	const featured_projects_limit = run('featured_projects_limit', () => limit(body, 'featured_projects_limit', 'Limit Featured Projects'));
	const latest_articles_limit = run('latest_articles_limit', () => limit(body, 'latest_articles_limit', 'Limit Latest Articles'));
	const status = run('status', () => {
		if (body.status !== 'draft' && body.status !== 'published') throw new Error('Status harus draft atau published.');
		return body.status as HomeStatus;
	});

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return {
		ok: true,
		data: {
			hero_status_label: hero_status_label!,
			hero_introduction: hero_introduction!,
			hero_primary_cta_label: hero_primary_cta_label!,
			hero_primary_cta_href: hero_primary_cta_href!,
			hero_secondary_cta_label: hero_secondary_cta_label!,
			hero_secondary_cta_href: hero_secondary_cta_href!,
			featured_projects_limit: featured_projects_limit!,
			latest_articles_limit: latest_articles_limit!,
			status: status!,
		},
	};
}
