import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isSameOriginRequest } from '../../../../lib/validation/projects';
import { validateBlogPayload } from '../../../../lib/validation/blog';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, url }) => {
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
		.insert(validation.data)
		.select()
		.single();

	if (error) {
		const status = error.code === '23505' ? 409 : 500;
		const message =
			error.code === '23505'
				? 'Slug sudah digunakan oleh artikel lain.'
				: 'Gagal menyimpan artikel.';
		return new Response(JSON.stringify({ error: message }), { status, headers });
	}

	return new Response(JSON.stringify({ ok: true, post: data }), { status: 201, headers });
};
