import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isSameOriginRequest } from '../../../../lib/validation/projects';
import { generateAboutProfileImageStoragePath, isManagedAboutProfileImagePath } from '../../../../lib/validation/about';
import { validateProjectImageFile } from '../../../../lib/validation/projects';

export const prerender = false;
const BUCKET = 'portfolio-media';

function json(body: unknown, status: number, headers: Headers) {
	return new Response(JSON.stringify(body), { status, headers });
}

async function adminContext(request: Request, cookies: Parameters<APIRoute>[0]['cookies'], url: URL) {
	const headers = new Headers({ 'Content-Type': 'application/json' });
	applyPrivateNoStoreHeaders(headers);
	if (!isSameOriginRequest(request, url)) return { headers, response: json({ error: 'Origin tidak diizinkan.' }, 403, headers) };
	const auth = await requireAdmin(request, cookies);
	if (!auth.ok) return { headers, response: json({ error: auth.status === 401 ? 'Unauthorized.' : 'Forbidden.' }, auth.status, headers) };
	return { headers, auth };
}

export const POST: APIRoute = async ({ request, cookies, url }) => {
	const context = await adminContext(request, cookies, url);
	if ('response' in context) return context.response;
	let formData: FormData;
	try { formData = await request.formData(); } catch { return json({ error: 'Format form-data tidak valid.' }, 400, context.headers); }
	const fileResult = await validateProjectImageFile(formData.get('file'));
	if (!fileResult.ok) return json({ error: fileResult.error }, 400, context.headers);
	const { data: profile, error: profileError } = await context.auth.supabase.from('about_profiles').select('id, profile_image_path').eq('singleton_key', 'default').maybeSingle();
	if (profileError || !profile) return json({ error: 'Profile About tidak ditemukan.' }, 404, context.headers);
	const storagePath = generateAboutProfileImageStoragePath(fileResult.ext);
	const { error: uploadError } = await context.auth.supabase.storage.from(BUCKET).upload(storagePath, await fileResult.file.arrayBuffer(), { contentType: fileResult.mime, upsert: false });
	if (uploadError) return json({ error: 'Gagal mengunggah foto profil.' }, 500, context.headers);
	const { error: updateError } = await context.auth.supabase.from('about_profiles').update({ profile_image_path: storagePath }).eq('id', profile.id);
	if (updateError) {
		await context.auth.supabase.storage.from(BUCKET).remove([storagePath]);
		return json({ error: 'Gagal menyimpan foto profil.' }, 500, context.headers);
	}
	let warning: string | undefined;
	if (isManagedAboutProfileImagePath(profile.profile_image_path)) {
		const { error } = await context.auth.supabase.storage.from(BUCKET).remove([profile.profile_image_path]);
		if (error) warning = 'Foto profil lama gagal dihapus dari Storage.';
	}
	const { data: signedUrlData } = await context.auth.supabase.storage.from(BUCKET).createSignedUrl(storagePath, 600);
	const publicUrl = signedUrlData?.signedUrl ?? null;
	return json({ ok: true, publicUrl, ...(warning ? { warning } : {}) }, 200, context.headers);
};

export const DELETE: APIRoute = async ({ request, cookies, url }) => {
	const context = await adminContext(request, cookies, url);
	if ('response' in context) return context.response;
	const { data: profile, error: profileError } = await context.auth.supabase.from('about_profiles').select('id, profile_image_path').eq('singleton_key', 'default').maybeSingle();
	if (profileError || !profile) return json({ error: 'Profile About tidak ditemukan.' }, 404, context.headers);
	if (!profile.profile_image_path) return json({ ok: true, alreadyEmpty: true }, 200, context.headers);
	const oldPath = profile.profile_image_path;
	if (!isManagedAboutProfileImagePath(oldPath)) return json({ error: 'Path foto profil tidak dikelola oleh About CMS.' }, 409, context.headers);

	const { data: clearedProfile, error: updateError } = await context.auth.supabase
		.from('about_profiles')
		.update({ profile_image_path: null })
		.eq('id', profile.id)
		.eq('profile_image_path', oldPath)
		.select('id')
		.maybeSingle();
	if (updateError) return json({ error: 'Gagal mengosongkan foto profil.' }, 500, context.headers);
	if (!clearedProfile) return json({ error: 'Foto profil berubah. Muat ulang halaman lalu coba lagi.' }, 409, context.headers);

	const { error: storageError } = await context.auth.supabase.storage.from(BUCKET).remove([oldPath]);
	if (storageError) return json({ ok: true, warning: 'Foto profil sudah dilepas dari database, tetapi file lama belum berhasil dibersihkan dari Storage.' }, 200, context.headers);
	return json({ ok: true }, 200, context.headers);
};
