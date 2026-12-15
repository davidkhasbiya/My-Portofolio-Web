import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isSameOriginRequest } from '../../../../lib/validation/projects';
import {
	generateCertificateStoragePath,
	validateCertificateMetadata,
	validatePdfFile,
} from '../../../../lib/validation/certificates';

export const prerender = false;

const BUCKET = 'certificates-private';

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

	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return new Response(JSON.stringify({ error: 'Format form-data tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const metaResult = validateCertificateMetadata(formData);
	const pdfResult = await validatePdfFile(formData.get('pdf'));

	if (!metaResult.ok || !pdfResult.ok) {
		const errors: Record<string, string> = metaResult.ok ? {} : { ...metaResult.errors };
		if (!pdfResult.ok) errors.pdf = pdfResult.error;
		return new Response(JSON.stringify({ error: 'Validasi gagal.', errors }), {
			status: 400,
			headers,
		});
	}

	const pdfPath = generateCertificateStoragePath();
	const fileBuffer = await pdfResult.file.arrayBuffer();

	const { error: uploadError } = await auth.supabase.storage
		.from(BUCKET)
		.upload(pdfPath, fileBuffer, {
			contentType: 'application/pdf',
			upsert: false,
		});

	if (uploadError) {
		return new Response(JSON.stringify({ error: 'Gagal mengunggah file PDF ke Storage.' }), {
			status: 500,
			headers,
		});
	}

	const { data, error: dbError } = await auth.supabase
		.from('certificates')
		.insert({
			...metaResult.data,
			pdf_path: pdfPath,
		})
		.select()
		.single();

	if (dbError) {
		// Cleanup orphan file if DB insert fails
		await auth.supabase.storage.from(BUCKET).remove([pdfPath]);
		return new Response(JSON.stringify({ error: 'Gagal menyimpan data sertifikat.' }), {
			status: 500,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true, certificate: data }), { status: 201, headers });
};
