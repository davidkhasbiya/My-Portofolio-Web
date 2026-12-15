import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import { isSameOriginRequest, isValidUuid } from '../../../../lib/validation/projects';
import {
	generateCertificateStoragePath,
	isManagedCertificatePath,
	validateCertificateMetadata,
	validatePdfFile,
} from '../../../../lib/validation/certificates';

export const prerender = false;

const BUCKET = 'certificates-private';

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
		return new Response(JSON.stringify({ error: 'ID sertifikat tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const { data: existing, error: fetchError } = await auth.supabase
		.from('certificates')
		.select('id, pdf_path')
		.eq('id', params.id)
		.maybeSingle();

	if (fetchError) {
		return new Response(JSON.stringify({ error: 'Gagal memeriksa data sertifikat.' }), {
			status: 500,
			headers,
		});
	}

	if (!existing) {
		return new Response(JSON.stringify({ error: 'Sertifikat tidak ditemukan.' }), {
			status: 404,
			headers,
		});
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
	const rawFile = formData.get('pdf');
	const hasNewFile = rawFile instanceof File && rawFile.size > 0;
	const pdfResult = hasNewFile ? await validatePdfFile(rawFile) : null;

	if (!metaResult.ok || (pdfResult && !pdfResult.ok)) {
		const errors: Record<string, string> = metaResult.ok ? {} : { ...metaResult.errors };
		if (pdfResult && !pdfResult.ok) errors.pdf = pdfResult.error;
		return new Response(JSON.stringify({ error: 'Validasi gagal.', errors }), {
			status: 400,
			headers,
		});
	}

	let newPdfPath: string | null = null;
	if (pdfResult && pdfResult.ok) {
		newPdfPath = generateCertificateStoragePath();
		const fileBuffer = await pdfResult.file.arrayBuffer();
		const { error: uploadError } = await auth.supabase.storage
			.from(BUCKET)
			.upload(newPdfPath, fileBuffer, {
				contentType: 'application/pdf',
				upsert: false,
			});

		if (uploadError) {
			return new Response(JSON.stringify({ error: 'Gagal mengunggah file PDF baru.' }), {
				status: 500,
				headers,
			});
		}
	}

	const { data: updated, error: updateError } = await auth.supabase
		.from('certificates')
		.update({
			...metaResult.data,
			...(newPdfPath ? { pdf_path: newPdfPath } : {}),
		})
		.eq('id', params.id)
		.select()
		.maybeSingle();

	if (updateError || !updated) {
		if (newPdfPath) {
			await auth.supabase.storage.from(BUCKET).remove([newPdfPath]);
		}
		return new Response(JSON.stringify({ error: 'Gagal memperbarui sertifikat.' }), {
			status: 500,
			headers,
		});
	}

	// Remove old file only after DB update succeeds
	if (newPdfPath && isManagedCertificatePath(existing.pdf_path)) {
		await auth.supabase.storage.from(BUCKET).remove([existing.pdf_path]);
	}

	return new Response(JSON.stringify({ ok: true, certificate: updated }), {
		status: 200,
		headers,
	});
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
		return new Response(JSON.stringify({ error: 'ID sertifikat tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const { data: existing, error: fetchError } = await auth.supabase
		.from('certificates')
		.select('id, pdf_path')
		.eq('id', params.id)
		.maybeSingle();

	if (fetchError) {
		return new Response(JSON.stringify({ error: 'Gagal memeriksa data sertifikat.' }), {
			status: 500,
			headers,
		});
	}

	if (!existing) {
		return new Response(JSON.stringify({ error: 'Sertifikat tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	const { error: deleteError } = await auth.supabase
		.from('certificates')
		.delete()
		.eq('id', params.id);

	if (deleteError) {
		return new Response(JSON.stringify({ error: 'Gagal menghapus sertifikat.' }), {
			status: 500,
			headers,
		});
	}

	if (isManagedCertificatePath(existing.pdf_path)) {
		await auth.supabase.storage.from(BUCKET).remove([existing.pdf_path]);
	}

	return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
};
