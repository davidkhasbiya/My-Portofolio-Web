import type { AstroCookies } from 'astro';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '../supabase/server';

export interface AdminUserRecord {
	user_id: string;
	email: string;
}

export type RequireAdminResult =
	| {
			ok: true;
			user: User;
			admin: AdminUserRecord;
			supabase: SupabaseClient;
	  }
	| {
			ok: false;
			status: 401 | 403;
			reason: 'unauthenticated' | 'forbidden';
	  };

/**
 * Sets private, non-cacheable headers on admin and auth responses.
 */
export function applyPrivateNoStoreHeaders(headers: Headers): void {
	headers.set('Cache-Control', 'private, no-store, max-age=0');
	headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
}

/**
 * Verifies the current request against Supabase Auth (getUser) and public.admin_users.
 * Fails closed on any missing/invalid session, missing env vars, or database error.
 */
export async function requireAdmin(
	request: Request,
	cookies: AstroCookies,
): Promise<RequireAdminResult> {
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const {
			data: { user },
			error: authError,
		} = await supabase.auth.getUser();

		if (authError || !user) {
			return { ok: false, status: 401, reason: 'unauthenticated' };
		}

		const { data: admin, error: dbError } = await supabase
			.from('admin_users')
			.select('user_id, email')
			.eq('user_id', user.id)
			.maybeSingle<AdminUserRecord>();

		if (dbError || !admin) {
			return { ok: false, status: 403, reason: 'forbidden' };
		}

		return { ok: true, user, admin, supabase };
	} catch {
		return { ok: false, status: 401, reason: 'unauthenticated' };
	}
}
