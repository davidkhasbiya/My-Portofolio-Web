export type AboutStatus = 'draft' | 'published';
export type AboutSetupItemType = 'operating_system' | 'device';
export type AboutProfileImageExt = 'jpg' | 'png' | 'webp';

export interface AboutProfileRecord {
	id: string;
	singleton_key: 'default';
	name: string;
	headline: string;
	short_description: string;
	about_me: string;
	journey_introduction: string;
	interests_introduction: string;
	direction_title: string;
	direction_description: string;
	profile_image_path: string | null;
	status: AboutStatus;
	created_at: string;
	updated_at: string;
}

export type AboutProfileInput = Omit<
	AboutProfileRecord,
	'id' | 'singleton_key' | 'created_at' | 'updated_at'
>;

export interface AboutJourneyRecord {
	id: string;
	profile_id: string;
	period: string;
	title: string;
	description: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutExperienceRecord {
	id: string;
	profile_id: string;
	period: string;
	organization: string;
	position: string;
	description: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutInterestRecord {
	id: string;
	profile_id: string;
	title: string;
	description: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutSkillGroupRecord {
	id: string;
	profile_id: string;
	title: string;
	description: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutSkillRecord {
	id: string;
	group_id: string;
	name: string;
	additional_info: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutEducationRecord {
	id: string;
	profile_id: string;
	institution: string;
	program: string;
	period: string;
	description: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export interface AboutSetupItemRecord {
	id: string;
	profile_id: string;
	item_type: AboutSetupItemType;
	name: string;
	details: string;
	label: string;
	sort_order: number;
	is_visible: boolean;
	created_at: string;
	updated_at: string;
}

export type AboutChildRecord =
	| AboutJourneyRecord
	| AboutExperienceRecord
	| AboutInterestRecord
	| AboutSkillGroupRecord
	| AboutSkillRecord
	| AboutEducationRecord
	| AboutSetupItemRecord;

export interface AboutChildInput {
	profile_id?: string;
	group_id?: string;
	period?: string;
	title?: string;
	organization?: string;
	position?: string;
	institution?: string;
	program?: string;
	description?: string;
	name?: string;
	additional_info?: string;
	details?: string;
	label?: string;
	item_type?: AboutSetupItemType;
	sort_order?: number;
	is_visible?: boolean;
}

// Accept the full PostgreSQL UUID text format, including deterministic seed UUIDs.
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/i;

export function generateAboutProfileImageStoragePath(ext: AboutProfileImageExt): string {
	return `about/profile/${crypto.randomUUID()}.${ext}`;
}

export function isManagedAboutProfileImagePath(path: string | null | undefined): path is string {
	return typeof path === 'string' && path.startsWith('about/profile/') && !path.includes('..');
}

export function isValidAboutUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID_REGEX.test(value);
}

function text(
	body: Record<string, unknown>,
	field: string,
	label: string,
	max: number,
	required = true,
): string {
	const value = typeof body[field] === 'string' ? body[field].trim() : '';
	if (required && !value) throw new Error(`${label} wajib diisi.`);
	if (value.length > max) throw new Error(`${label} maksimal ${max} karakter.`);
	if (HTML_TAG_REGEX.test(value)) throw new Error(`${label} tidak boleh berisi HTML mentah.`);
	return value;
}

function sortOrder(body: Record<string, unknown>): number {
	const value = body.sort_order;
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
		throw new Error('sort_order harus berupa integer non-negatif.');
	}
	return value;
}

function visible(body: Record<string, unknown>): boolean {
	if (typeof body.is_visible !== 'boolean') throw new Error('is_visible harus berupa boolean.');
	return body.is_visible;
}

function result<T>(callback: () => T): { ok: true; data: T } | { ok: false; errors: Record<string, string> } {
	try {
		return { ok: true, data: callback() };
	} catch (error) {
		return { ok: false, errors: { _form: error instanceof Error ? error.message : 'Payload tidak valid.' } };
	}
}

export function validateAboutProfilePayload(raw: unknown):
	| { ok: true; data: AboutProfileInput }
	| { ok: false; errors: Record<string, string> } {
	if (!raw || typeof raw !== 'object') return { ok: false, errors: { _form: 'Payload tidak valid.' } };
	const body = raw as Record<string, unknown>;
	return result(() => ({
		name: text(body, 'name', 'Nama', 120),
		headline: text(body, 'headline', 'Headline', 160, false),
		short_description: text(body, 'short_description', 'Deskripsi singkat', 500, false),
		about_me: text(body, 'about_me', 'About Me', 10000, false),
		journey_introduction: text(body, 'journey_introduction', 'Intro journey', 1000, false),
		interests_introduction: text(body, 'interests_introduction', 'Intro interests', 1000, false),
		direction_title: text(body, 'direction_title', 'Judul arah', 160, false),
		direction_description: text(body, 'direction_description', 'Deskripsi arah', 3000, false),
		profile_image_path:
			typeof body.profile_image_path === 'string' && body.profile_image_path.trim()
				? body.profile_image_path.trim()
				: null,
		status:
			body.status === 'published' || body.status === 'draft'
				? body.status
				: (() => {
					throw new Error('Status harus draft atau published.');
				  })(),
	}));
}

export function validateAboutChildPayload(
	raw: unknown,
	type: 'journey' | 'experience' | 'interest' | 'skill_group' | 'skill' | 'education' | 'setup',
): { ok: true; data: AboutChildInput } | { ok: false; errors: Record<string, string> } {
	if (!raw || typeof raw !== 'object') return { ok: false, errors: { _form: 'Payload tidak valid.' } };
	const body = raw as Record<string, unknown>;
	return result(() => {
		const data: AboutChildInput = { sort_order: sortOrder(body), is_visible: visible(body) };
		if (type !== 'skill') data.profile_id = isValidAboutUuid(body.profile_id) ? body.profile_id : (() => { throw new Error('profile_id tidak valid.'); })();
		if (type === 'skill') data.group_id = isValidAboutUuid(body.group_id) ? body.group_id : (() => { throw new Error('group_id tidak valid.'); })();
		if (type === 'journey') {
			data.period = text(body, 'period', 'Periode', 80);
			data.title = text(body, 'title', 'Judul', 160);
			data.description = text(body, 'description', 'Deskripsi', 5000, false);
		} else if (type === 'experience') {
			data.period = text(body, 'period', 'Periode', 80);
			data.organization = text(body, 'organization', 'Organisasi', 160);
			data.position = text(body, 'position', 'Posisi', 160);
			data.description = text(body, 'description', 'Deskripsi', 5000, false);
		} else if (type === 'interest' || type === 'skill_group') {
			data.title = text(body, 'title', 'Judul', 160);
			data.description = text(body, 'description', 'Deskripsi', 5000, false);
		} else if (type === 'skill') {
			data.name = text(body, 'name', 'Nama skill', 120);
			data.additional_info = text(body, 'additional_info', 'Informasi tambahan', 500, false);
		} else if (type === 'education') {
			data.institution = text(body, 'institution', 'Institusi', 200);
			data.program = text(body, 'program', 'Program studi', 200);
			data.period = text(body, 'period', 'Periode', 80);
			data.description = text(body, 'description', 'Deskripsi', 5000, false);
		} else {
			data.item_type = body.item_type === 'operating_system' || body.item_type === 'device' ? body.item_type : (() => { throw new Error('item_type tidak valid.'); })();
			data.name = text(body, 'name', 'Nama', 160);
			data.details = text(body, 'details', 'Detail', 1000, false);
			data.label = text(body, 'label', 'Label', 120, false);
		}
		return data;
	});
}
