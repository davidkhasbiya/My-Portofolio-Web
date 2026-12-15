import type { APIRoute } from 'astro';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { applyPrivateNoStoreHeaders } from '../../../lib/auth/require-admin';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		await supabase.auth.signOut();
	} catch {
		// Fail-safe: proceed with redirect even if Supabase env is not configured
	}

	const accept = request.headers.get('accept') ?? '';
	if (accept.includes('application/json')) {
		const headers = new Headers({ 'Content-Type': 'application/json' });
		applyPrivateNoStoreHeaders(headers);
		return new Response(JSON.stringify({ ok: true, redirectTo: '/admin/login' }), {
			status: 200,
			headers,
		});
	}

	const response = redirect('/admin/login', 303);
	applyPrivateNoStoreHeaders(response.headers);
	return response;
};
