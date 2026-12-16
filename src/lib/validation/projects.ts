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
	overview: string | null;
	problem: string | null;
	solution: string | null;
	features: string[];
	preview_image_path: string | null;
	github_url: string | null;
	live_demo_url: string | null;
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
	overview: string | null;
	problem: string | null;
	solution: string | null;
	features: string[];
	github_url: string | null;
	live_demo_url: string | null;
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

function isValidHttpUrl(value: string): boolean {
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

	const rawOverview = typeof body.overview === 'string' ? body.overview.trim() : '';
	const overview = rawOverview ? rawOverview : null;

	const rawProblem = typeof body.problem === 'string' ? body.problem.trim() : '';
	const problem = rawProblem ? rawProblem : null;

	const rawSolution = typeof body.solution === 'string' ? body.solution.trim() : '';
	const solution = rawSolution ? rawSolution : null;

	let features: string[] = [];
	if (Array.isArray(body.features)) {
		features = body.features.map((item) => String(item).trim()).filter(Boolean);
	} else if (typeof body.features === 'string') {
		features = body.features
			.split('\n')
			.map((item) => item.trim())
			.filter(Boolean);
	}

	const rawGithubUrl = typeof body.github_url === 'string' ? body.github_url.trim() : '';
	const github_url = rawGithubUrl ? rawGithubUrl : null;
	if (github_url && !isValidHttpUrl(github_url)) {
		errors.github_url = 'GitHub URL harus berupa URL http:// atau https:// yang valid.';
	}

	const rawLiveDemoUrl = typeof body.live_demo_url === 'string' ? body.live_demo_url.trim() : '';
	const live_demo_url = rawLiveDemoUrl ? rawLiveDemoUrl : null;
	if (live_demo_url && !isValidHttpUrl(live_demo_url)) {
		errors.live_demo_url = 'Live Demo URL harus berupa URL http:// atau https:// yang valid.';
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
			overview,
			problem,
			solution,
			features,
			github_url,
			live_demo_url,
			status,
		},
	};
}

export const MAX_PROJECT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export type ProjectImageKind = 'main' | 'gallery';
export type AllowedImageExt = 'jpg' | 'png' | 'webp';
export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

const ALLOWED_IMAGE_MIMES = new Set<string>(['image/jpeg', 'image/png', 'image/webp']);

function detectImageTypeFromMagicBytes(
	bytes: Uint8Array,
): { ext: AllowedImageExt; mime: AllowedImageMime } | null {
	// JPEG: FF D8 FF
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return { ext: 'jpg', mime: 'image/jpeg' };
	}

	// PNG: 89 50 4E 47 0D 0A 1A 0A
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	) {
		return { ext: 'png', mime: 'image/png' };
	}

	// WebP: "RIFF" (0..3) + "WEBP" (8..11)
	if (
		bytes.length >= 12 &&
		bytes[0] === 0x52 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x46 &&
		bytes[8] === 0x57 &&
		bytes[9] === 0x45 &&
		bytes[10] === 0x42 &&
		bytes[11] === 0x50
	) {
		return { ext: 'webp', mime: 'image/webp' };
	}

	return null;
}

export async function validateProjectImageFile(
	file: unknown,
): Promise<
	| { ok: true; file: File; ext: AllowedImageExt; mime: AllowedImageMime }
	| { ok: false; error: string }
> {
	if (!(file instanceof File) || file.size === 0) {
		return { ok: false, error: 'File gambar wajib diunggah.' };
	}

	if (file.size > MAX_PROJECT_IMAGE_BYTES) {
		return { ok: false, error: 'Ukuran file gambar maksimal 5 MB.' };
	}

	if (file.type && !ALLOWED_IMAGE_MIMES.has(file.type)) {
		return { ok: false, error: 'Tipe MIME gambar harus JPEG, PNG, atau WebP.' };
	}

	const headerBytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
	const detected = detectImageTypeFromMagicBytes(headerBytes);
	if (!detected) {
		return {
			ok: false,
			error: 'Format gambar tidak valid. Hanya JPEG, PNG, dan WebP yang diizinkan.',
		};
	}

	return { ok: true, file, ext: detected.ext, mime: detected.mime };
}

export function generateProjectImageStoragePath(
	projectId: string,
	kind: ProjectImageKind,
	ext: AllowedImageExt,
): string {
	return `projects/${projectId}/${kind}/${crypto.randomUUID()}.${ext}`;
}

export function isManagedProjectImagePath(
	projectId: string,
	path: string | null | undefined,
): path is string {
	return (
		typeof path === 'string' &&
		path.startsWith(`projects/${projectId}/`) &&
		!path.includes('..')
	);
}

export function isSameOriginRequest(request: Request, url: URL): boolean {
	const origin = request.headers.get('origin');
	if (!origin) return true;
	return origin === url.origin;
}
