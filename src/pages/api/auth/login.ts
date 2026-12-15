import type { APIRoute } from 'astro';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { applyPrivateNoStoreHeaders } from '../../../lib/auth/require-admin';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);

	let email = '';
	let password = '';

	try {
		const contentType = request.headers.get('content-type') ?? '';
		if (contentType.includes('application/json')) {
			const body = await request.json();
			email = typeof body?.email === 'string' ? body.email.trim() : '';
			password = typeof body?.password === 'string' ? body.password : '';
		} else {
			const formData = await request.formData();
			email = String(formData.get('email') ?? '').trim();
			password = String(formData.get('password') ?? '');
		}
	} catch {
		return new Response(JSON.stringify({ error: 'Format permintaan tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	if (!email || !password) {
		return new Response(JSON.stringify({ error: 'Email dan password wajib diisi.' }), {
			status: 400,
			headers,
		});
	}

	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error: signInError } = await supabase.auth.signInWithPassword({
			email,
			password,
		});

		if (signInError || !data.user) {
			return new Response(JSON.stringify({ error: 'Email atau password tidak valid.' }), {
				status: 401,
				headers,
			});
		}

		const { data: admin, error: adminError } = await supabase
			.from('admin_users')
			.select('user_id')
			.eq('user_id', data.user.id)
			.maybeSingle();

		if (adminError || !admin) {
			await supabase.auth.signOut();
			return new Response(
				JSON.stringify({ error: 'Akun ini tidak memiliki akses admin.' }),
				{
					status: 403,
					headers,
				},
			);
		}

		return new Response(JSON.stringify({ ok: true, redirectTo: '/admin' }), {
			status: 200,
			headers,
		});
	} catch {
		return new Response(
			JSON.stringify({ error: 'Konfigurasi autentikasi server belum tersedia.' }),
			{
				status: 500,
				headers,
			},
		);
	}
};
