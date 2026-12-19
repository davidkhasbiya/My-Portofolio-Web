import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { validateAboutProfilePayload } from '../../../../lib/validation/about';
import { isSameOriginRequest } from '../../../../lib/validation/projects';
import { getAdminAbout, updateAboutProfile } from '../../../../lib/repositories/about';

export const prerender = false;

export const PATCH: APIRoute = async ({ request, cookies, url }) => {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);
	if (!isSameOriginRequest(request, url)) return new Response(JSON.stringify({ error: 'Origin tidak diizinkan.' }), { status: 403, headers });
	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) return new Response(JSON.stringify({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }), { status: auth.status, headers });
	let body: unknown;
	try { body = await request.json(); } catch { return new Response(JSON.stringify({ error: 'Body JSON tidak valid.' }), { status: 400, headers }); }
	const validation = validateAboutProfilePayload(body);
	if (!validation.ok) return new Response(JSON.stringify({ error: 'Validasi gagal.', errors: validation.errors }), { status: 400, headers });
	const existing = await getAdminAbout(auth.supabase);
	if (!existing?.profile) return new Response(JSON.stringify({ error: 'Profile About tidak ditemukan.' }), { status: 404, headers });
	const { data, error } = await updateAboutProfile(auth.supabase, { ...validation.data, profile_image_path: existing.profile.profile_image_path });
	if (error) return new Response(JSON.stringify({ error: 'Gagal memperbarui profile About.' }), { status: 500, headers });
	if (!data) return new Response(JSON.stringify({ error: 'Profile About tidak ditemukan.' }), { status: 404, headers });
	return new Response(JSON.stringify({ ok: true, profile: data }), { status: 200, headers });
};
