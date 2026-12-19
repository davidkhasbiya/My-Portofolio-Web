import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../lib/auth/require-admin';
import { updateHomeProfile } from '../../../lib/repositories/home';
import { validateHomePayload } from '../../../lib/validation/home';
import { isSameOriginRequest } from '../../../lib/validation/projects';

export const prerender = false;

export const PATCH: APIRoute = async ({ request, cookies, url }) => {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);

	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) {
		return new Response(
			JSON.stringify({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }),
			{ status: auth.status, headers },
		);
	}

	if (!isSameOriginRequest(request, url)) {
		return new Response(JSON.stringify({ error: 'Origin tidak diizinkan.' }), {
			status: 403,
			headers,
		});
	}

	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return new Response(JSON.stringify({ error: 'Body JSON tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const validation = validateHomePayload(rawBody);
	if (!validation.ok) {
		return new Response(
			JSON.stringify({ error: 'Validasi gagal.', errors: validation.errors }),
			{ status: 400, headers },
		);
	}

	const result = await updateHomeProfile(request, cookies, validation.data);
	if (result.error) {
		if (result.error.message === 'Home profile singleton tidak ditemukan.') {
			return new Response(JSON.stringify({ error: result.error.message }), { status: 404, headers });
		}
		return new Response(JSON.stringify({ error: 'Gagal memperbarui Home profile.' }), {
			status: 500,
			headers,
		});
	}

	if (!result.data) {
		return new Response(JSON.stringify({ error: 'Home profile singleton tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true, home: result.data }), { status: 200, headers });
};
