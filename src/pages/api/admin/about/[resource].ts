import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isValidAboutUuid, validateAboutChildPayload } from '../../../../lib/validation/about';
import { isSameOriginRequest } from '../../../../lib/validation/projects';
import { createAboutItem, deleteAboutItem, getAdminAbout, getAdminAboutItem, updateAboutItem } from '../../../../lib/repositories/about';

export const prerender = false;

const resources = {
	journey: { table: 'about_journey_items', type: 'journey' },
	experiences: { table: 'about_experiences', type: 'experience' },
	interests: { table: 'about_interests', type: 'interest' },
	'skill-groups': { table: 'about_skill_groups', type: 'skill_group' },
	skills: { table: 'about_skills', type: 'skill' },
	education: { table: 'about_education', type: 'education' },
	setup: { table: 'about_setup_items', type: 'setup' },
} as const;

type ResourceKey = keyof typeof resources;

function response(body: unknown, status: number, headers: Headers) {
	return new Response(JSON.stringify(body), { status, headers });
}

async function authorize(request: Request, cookies: Parameters<APIRoute>[0]['cookies'], url: URL) {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);
	if (!isSameOriginRequest(request, url)) return { headers, result: response({ error: 'Origin tidak diizinkan.' }, 403, headers) };
	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) return { headers, result: response({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }, auth.status, headers) };
	return { headers, auth };
}

async function parsePayload(request: Request) {
	try { return await request.json(); } catch { return undefined; }
}

export const POST: APIRoute = async ({ params, request, cookies, url }) => {
	const authResult = await authorize(request, cookies, url);
	if ('result' in authResult) return authResult.result;
	const resource = params.resource as ResourceKey;
	const config = resources[resource];
	if (!config) return response({ error: 'Resource About tidak valid.' }, 404, authResult.headers);
	const body = await parsePayload(request);
	if (body === undefined) return response({ error: 'Body JSON tidak valid.' }, 400, authResult.headers);
	const about = await getAdminAbout(authResult.auth.supabase);
	if (!about?.profile) return response({ error: 'Profile About tidak ditemukan.' }, 404, authResult.headers);
	const validation = validateAboutChildPayload({ ...(body as Record<string, unknown>), profile_id: about.profile.id }, config.type);
	if (!validation.ok) return response({ error: 'Validasi gagal.', errors: validation.errors }, 400, authResult.headers);
	if (config.type === 'skill') {
		const group = await getAdminAboutItem(authResult.auth.supabase, 'about_skill_groups', validation.data.group_id!);
		if (!group || group.profile_id !== about.profile.id) return response({ error: 'Skill group tidak valid.' }, 400, authResult.headers);
	}
	const { data, error } = await createAboutItem(authResult.auth.supabase, config.table, validation.data as Record<string, unknown>);
	if (error) return response({ error: 'Gagal membuat item About.' }, 500, authResult.headers);
	return response({ ok: true, item: data }, 201, authResult.headers);
};

export const PATCH: APIRoute = async ({ params, request, cookies, url }) => {
	const authResult = await authorize(request, cookies, url);
	if ('result' in authResult) return authResult.result;
	const resource = params.resource as ResourceKey;
	const config = resources[resource];
	const id = params.id ?? url.searchParams.get('id') ?? undefined;
	if (!config || !isValidAboutUuid(id)) return response({ error: 'Resource atau ID tidak valid.' }, 400, authResult.headers);
	const body = await parsePayload(request);
	if (body === undefined) return response({ error: 'Body JSON tidak valid.' }, 400, authResult.headers);
	const about = await getAdminAbout(authResult.auth.supabase);
	if (!about?.profile) return response({ error: 'Profile About tidak ditemukan.' }, 404, authResult.headers);
	const existing = await getAdminAboutItem(authResult.auth.supabase, config.table, id);
	if (!existing) return response({ error: 'Item About tidak ditemukan.' }, 404, authResult.headers);
	const clientPayload = body as Record<string, unknown>;
	const mergedPayload = {
		...existing,
		...clientPayload,
		profile_id: about.profile.id,
		group_id: clientPayload.group_id ?? existing.group_id,
		sort_order: clientPayload.sort_order ?? existing.sort_order,
	};
	const validation = validateAboutChildPayload(mergedPayload, config.type);
	if (!validation.ok) return response({ error: 'Validasi gagal.', errors: validation.errors }, 400, authResult.headers);
	if (config.type === 'skill_group' && existing.profile_id !== about.profile.id) return response({ error: 'Item tidak terkait profile About.' }, 403, authResult.headers);
	if (config.type !== 'skill' && existing.profile_id !== about.profile.id) return response({ error: 'Item tidak terkait profile About.' }, 403, authResult.headers);
	if (config.type === 'skill') {
		const group = await getAdminAboutItem(authResult.auth.supabase, 'about_skill_groups', validation.data.group_id!);
		if (!group || group.profile_id !== about.profile.id) return response({ error: 'Skill group tidak valid.' }, 400, authResult.headers);
	}
	const { data, error } = await updateAboutItem(authResult.auth.supabase, config.table, id, validation.data as Record<string, unknown>);
	if (error) return response({ error: 'Gagal memperbarui item About.' }, 500, authResult.headers);
	return response({ ok: true, item: data }, 200, authResult.headers);
};

export const DELETE: APIRoute = async ({ params, request, cookies, url }) => {
	const authResult = await authorize(request, cookies, url);
	if ('result' in authResult) return authResult.result;
	const resource = params.resource as ResourceKey;
	const config = resources[resource];
	const id = params.id ?? url.searchParams.get('id') ?? undefined;
	if (!config || !isValidAboutUuid(id)) return response({ error: 'Resource atau ID tidak valid.' }, 400, authResult.headers);
	const about = await getAdminAbout(authResult.auth.supabase);
	const existing = await getAdminAboutItem(authResult.auth.supabase, config.table, id);
	if (!about?.profile || !existing) return response({ error: 'Item About tidak ditemukan.' }, 404, authResult.headers);
	if (config.type === 'skill_group') {
		const current = about.skills.filter((skill) => skill.group_id === id);
		if (current.length > 0) return response({ error: 'Skill group masih memiliki skills. Hapus atau pindahkan skills terlebih dahulu.' }, 409, authResult.headers);
	}
	if ('profile_id' in existing && existing.profile_id !== about.profile.id) return response({ error: 'Item tidak terkait profile About.' }, 403, authResult.headers);
	const { error } = await deleteAboutItem(authResult.auth.supabase, config.table, id);
	if (error) return response({ error: 'Gagal menghapus item About.' }, 500, authResult.headers);
	return response({ ok: true }, 200, authResult.headers);
};
