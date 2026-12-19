export type ContactStatus = 'draft' | 'published';

export interface ContactProfileRecord {
	id: string;
	singleton_key: 'default';
	section_label: string;
	heading: string;
	description: string;
	email: string;
	email_cta_label: string;
	whatsapp_url: string | null;
	github_url: string | null;
	linkedin_url: string | null;
	instagram_url: string | null;
	footer_cta_text: string;
	status: ContactStatus;
	created_at: string;
	updated_at: string;
}

export type ContactProfileInput = Omit<
	ContactProfileRecord,
	'id' | 'singleton_key' | 'created_at' | 'updated_at'
>;

const ALLOWED_FIELDS = new Set([
	'section_label',
	'heading',
	'description',
	'email',
	'email_cta_label',
	'whatsapp_url',
	'github_url',
	'linkedin_url',
	'instagram_url',
	'footer_cta_text',
	'status',
]);

const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(body: Record<string, unknown>, field: string, label: string, max: number): string {
	const value = typeof body[field] === 'string' ? body[field].trim() : '';
	if (!value) throw new Error(`${label} wajib diisi.`);
	if (value.length > max) throw new Error(`${label} maksimal ${max} karakter.`);
	if (HTML_TAG_REGEX.test(value)) throw new Error(`${label} tidak boleh berisi HTML mentah.`);
	return value;
}

function optionalUrl(body: Record<string, unknown>, field: string, label: string): string | null {
	const raw = typeof body[field] === 'string' ? body[field].trim() : '';
	if (!raw) return null;
	if (raw.length > 2048) throw new Error(`${label} maksimal 2048 karakter.`);
	try {
		const url = new URL(raw);
		if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
			throw new Error();
		}
		return url.toString();
	} catch {
		throw new Error(`${label} harus berupa URL HTTP atau HTTPS yang valid.`);
	}
}

export function validateContactPayload(raw: unknown):
	| { ok: true; data: ContactProfileInput }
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

	const section_label = run('section_label', () => text(body, 'section_label', 'Label section', 80));
	const heading = run('heading', () => text(body, 'heading', 'Heading', 200));
	const description = run('description', () => text(body, 'description', 'Deskripsi', 2000));
	const email = run('email', () => {
		const value = text(body, 'email', 'Email', 320);
		if (!EMAIL_REGEX.test(value)) throw new Error('Email tidak valid.');
		return value;
	});
	const email_cta_label = run('email_cta_label', () => text(body, 'email_cta_label', 'Label CTA email', 100));
	const whatsapp_url = run('whatsapp_url', () => optionalUrl(body, 'whatsapp_url', 'WhatsApp URL'));
	const github_url = run('github_url', () => optionalUrl(body, 'github_url', 'GitHub URL'));
	const linkedin_url = run('linkedin_url', () => optionalUrl(body, 'linkedin_url', 'LinkedIn URL'));
	const instagram_url = run('instagram_url', () => optionalUrl(body, 'instagram_url', 'Instagram URL'));
	const footer_cta_text = run('footer_cta_text', () => text(body, 'footer_cta_text', 'Footer CTA', 200));
	const status = run('status', () => {
		if (body.status !== 'draft' && body.status !== 'published') {
			throw new Error('Status harus draft atau published.');
		}
		return body.status as ContactStatus;
	});

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return {
		ok: true,
		data: {
			section_label: section_label!,
			heading: heading!,
			description: description!,
			email: email!,
			email_cta_label: email_cta_label!,
			whatsapp_url: whatsapp_url!,
			github_url: github_url!,
			linkedin_url: linkedin_url!,
			instagram_url: instagram_url!,
			footer_cta_text: footer_cta_text!,
			status: status!,
		},
	};
}
