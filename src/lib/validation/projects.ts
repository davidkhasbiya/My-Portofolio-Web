export interface ProjectRecord {
	id: string;
	title: string;
	slug: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	link_label: string;
	href: string;
	external: boolean;
	featured: boolean;
	featured_order: number | null;
	featured_description: string | null;
	status: 'draft' | 'published';
	created_at: string;
	updated_at: string;
}

export interface ProjectInput {
	title: string;
	slug: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	link_label: string;
	href: string;
	external: boolean;
	featured: boolean;
	featured_order: number | null;
	featured_description: string | null;
	status: 'draft' | 'published';
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_REGEX = /^\d{4}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | undefined): id is string {
	return typeof id === 'string' && UUID_REGEX.test(id);
}

function isValidHref(value: string): boolean {
	if (value.startsWith('/')) {
		return value.length > 1 && !value.startsWith('//');
	}
	try {
		const parsed = new URL(value);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:';
	} catch {
		return false;
	}
}

export function validateProjectPayload(
	raw: unknown,
): { ok: true; data: ProjectInput } | { ok: false; errors: Record<string, string> } {
	if (!raw || typeof raw !== 'object') {
		return { ok: false, errors: { _form: 'Payload tidak valid.' } };
	}

	const body = raw as Record<string, unknown>;
	const errors: Record<string, string> = {};

	const title = typeof body.title === 'string' ? body.title.trim() : '';
	if (!title) errors.title = 'Judul wajib diisi.';
	else if (title.length > 120) errors.title = 'Judul maksimal 120 karakter.';

	const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
	if (!slug) errors.slug = 'Slug wajib diisi.';
	else if (slug.length > 120 || !SLUG_REGEX.test(slug)) {
		errors.slug = 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).';
	}

	const year = typeof body.year === 'string' ? body.year.trim() : '';
	if (!YEAR_REGEX.test(year)) errors.year = 'Tahun harus 4 digit angka (mis. 2026).';

	const category = body.category === 'software' || body.category === 'design' ? body.category : null;
	if (!category) errors.category = 'Kategori harus software atau design.';

	let stack: string[] = [];
	if (Array.isArray(body.stack)) {
		stack = body.stack.map((item) => String(item).trim()).filter(Boolean);
	} else if (typeof body.stack === 'string') {
		stack = body.stack
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
	}
	if (stack.length === 0) errors.stack = 'Minimal 1 teknologi pada stack.';

	const link_label = typeof body.link_label === 'string' ? body.link_label.trim() : '';
	if (!link_label) errors.link_label = 'Label tautan wajib diisi (mis. GitHub, Live, Figma).';
	else if (link_label.length > 40) errors.link_label = 'Label tautan maksimal 40 karakter.';

	const href = typeof body.href === 'string' ? body.href.trim() : '';
	if (!href || !isValidHref(href)) {
		errors.href = 'URL harus diawali https://, http://, atau /.';
	}

	const external = Boolean(body.external);
	const featured = Boolean(body.featured);

	let featured_order: number | null = null;
	if (body.featured_order !== undefined && body.featured_order !== null && body.featured_order !== '') {
		const num = Number(body.featured_order);
		if (!Number.isInteger(num) || num < 1 || num > 99) {
			errors.featured_order = 'Urutan featured harus bilangan bulat 1–99.';
		} else {
			featured_order = num;
		}
	}

	const featured_description =
		typeof body.featured_description === 'string' && body.featured_description.trim()
			? body.featured_description.trim()
			: null;
	if (featured_description && featured_description.length > 500) {
		errors.featured_description = 'Deskripsi featured maksimal 500 karakter.';
	}

	const status = body.status === 'published' ? 'published' : body.status === 'draft' ? 'draft' : null;
	if (!status) errors.status = 'Status harus draft atau published.';

	if (Object.keys(errors).length > 0 || !category || !status) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		data: {
			title,
			slug,
			year,
			category,
			stack,
			link_label,
			href,
			external,
			featured,
			featured_order,
			featured_description,
			status,
		},
	};
}

export function isSameOriginRequest(request: Request, url: URL): boolean {
	const origin = request.headers.get('origin');
	if (!origin) return true;
	return origin === url.origin;
}
