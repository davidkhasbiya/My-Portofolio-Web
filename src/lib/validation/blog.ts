export interface BlogPostRecord {
	id: string;
	title: string;
	slug: string;
	description: string;
	content: string;
	tags: string[];
	thumbnail_path: string | null;
	status: 'draft' | 'published';
	published_at: string | null;
	created_at: string;
	updated_at: string;
}

export interface BlogPostInput {
	title: string;
	slug: string;
	description: string;
	content: string;
	tags: string[];
	thumbnail_path: string | null;
	status: 'draft' | 'published';
	published_at: string | null;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidThumbnailPath(value: string): boolean {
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

export function validateBlogPayload(
	raw: unknown,
): { ok: true; data: BlogPostInput } | { ok: false; errors: Record<string, string> } {
	if (!raw || typeof raw !== 'object') {
		return { ok: false, errors: { _form: 'Payload tidak valid.' } };
	}

	const body = raw as Record<string, unknown>;
	const errors: Record<string, string> = {};

	const title = typeof body.title === 'string' ? body.title.trim() : '';
	if (!title) errors.title = 'Judul artikel wajib diisi.';
	else if (title.length > 160) errors.title = 'Judul maksimal 160 karakter.';

	const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
	if (!slug) errors.slug = 'Slug wajib diisi.';
	else if (slug.length > 160 || !SLUG_REGEX.test(slug)) {
		errors.slug = 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).';
	}

	const description = typeof body.description === 'string' ? body.description.trim() : '';
	if (!description) errors.description = 'Ringkasan (description) wajib diisi.';
	else if (description.length > 400) errors.description = 'Ringkasan maksimal 400 karakter.';

	const content = typeof body.content === 'string' ? body.content.trim() : '';
	if (!content) errors.content = 'Konten artikel (Markdown) wajib diisi.';

	let tags: string[] = [];
	if (Array.isArray(body.tags)) {
		tags = body.tags.map((item) => String(item).trim()).filter(Boolean);
	} else if (typeof body.tags === 'string') {
		tags = body.tags
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
	}

	const rawThumb = typeof body.thumbnail_path === 'string' ? body.thumbnail_path.trim() : '';
	const thumbnail_path = rawThumb ? rawThumb : null;
	if (thumbnail_path && !isValidThumbnailPath(thumbnail_path)) {
		errors.thumbnail_path = 'Thumbnail harus berupa URL https:// atau path /... yang valid.';
	}

	const status = body.status === 'published' ? 'published' : body.status === 'draft' ? 'draft' : null;
	if (!status) errors.status = 'Status harus draft atau published.';

	let published_at: string | null = null;
	if (typeof body.published_at === 'string' && body.published_at.trim()) {
		const parsedDate = new Date(body.published_at.trim());
		if (Number.isNaN(parsedDate.getTime())) {
			errors.published_at = 'Format tanggal publikasi tidak valid.';
		} else {
			published_at = parsedDate.toISOString();
		}
	} else if (status === 'published') {
		published_at = new Date().toISOString();
	}

	if (Object.keys(errors).length > 0 || !status) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		data: {
			title,
			slug,
			description,
			content,
			tags,
			thumbnail_path,
			status,
			published_at,
		},
	};
}
