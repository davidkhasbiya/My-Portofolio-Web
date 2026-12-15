import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isSameOriginRequest, isValidUuid } from '../../../../lib/validation/projects';
import { validateBlogPayload } from '../../../../lib/validation/blog';

export const prerender = false;

export const PATCH: APIRoute = async ({ params, request, cookies, url }) => {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);

	if (!isSameOriginRequest(request, url)) {
		return new Response(JSON.stringify({ error: 'Origin tidak diizinkan.' }), {
			status: 403,
			headers,
		});
	}

	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) {
		return new Response(
			JSON.stringify({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }),
			{ status: auth.status, headers },
		);
	}

	if (!isValidUuid(params.id)) {
		return new Response(JSON.stringify({ error: 'ID artikel tidak valid.' }), {
			status: 400,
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

	const validation = validateBlogPayload(rawBody);
	if (!validation.ok) {
		return new Response(
			JSON.stringify({ error: 'Validasi gagal.', errors: validation.errors }),
			{ status: 400, headers },
		);
	}

	const { data, error } = await auth.supabase
		.from('blog_posts')
		.update(validation.data)
		.eq('id', params.id)
		.select()
		.maybeSingle();

	if (error) {
		const status = error.code === '23505' ? 409 : 500;
		const message =
			error.code === '23505'
				? 'Slug sudah digunakan oleh artikel lain.'
				: 'Gagal memperbarui artikel.';
		return new Response(JSON.stringify({ error: message }), { status, headers });
	}

	if (!data) {
		return new Response(JSON.stringify({ error: 'Artikel tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true, post: data }), { status: 200, headers });
};

export const DELETE: APIRoute = async ({ params, request, cookies, url }) => {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);

	if (!isSameOriginRequest(request, url)) {
		return new Response(JSON.stringify({ error: 'Origin tidak diizinkan.' }), {
			status: 403,
			headers,
		});
	}

	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) {
		return new Response(
			JSON.stringify({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }),
			{ status: auth.status, headers },
		);
	}

	if (!isValidUuid(params.id)) {
		return new Response(JSON.stringify({ error: 'ID artikel tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const { error } = await auth.supabase.from('blog_posts').delete().eq('id', params.id);

	if (error) {
		return new Response(JSON.stringify({ error: 'Gagal menghapus artikel.' }), {
			status: 500,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
};
