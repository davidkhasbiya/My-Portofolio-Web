import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../../lib/auth/require-admin';
import {
	generateProjectImageStoragePath,
	isManagedProjectImagePath,
	isSameOriginRequest,
	isValidUuid,
	validateProjectImageFile,
	type ProjectImageKind,
} from '../../../../../lib/validation/projects';

export const prerender = false;

const BUCKET = 'portfolio-media';

export const POST: APIRoute = async ({ params, request, cookies, url }) => {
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

	const projectId = params.id;
	if (!isValidUuid(projectId)) {
		return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const { data: project, error: projectError } = await auth.supabase
		.from('projects')
		.select('id, preview_image_path')
		.eq('id', projectId)
		.maybeSingle();

	if (projectError || !project) {
		return new Response(JSON.stringify({ error: 'Project tidak ditemukan.' }), {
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

	const rawKind = String(formData.get('kind') ?? '');
	if (rawKind !== 'main' && rawKind !== 'gallery') {
		return new Response(
			JSON.stringify({ error: 'Field kind harus bernilai main atau gallery.' }),
			{ status: 400, headers },
		);
	}
	const kind: ProjectImageKind = rawKind;

	const fileResult = await validateProjectImageFile(formData.get('file'));
	if (!fileResult.ok) {
		return new Response(JSON.stringify({ error: fileResult.error }), {
			status: 400,
			headers,
		});
	}

	const altText = String(formData.get('alt_text') ?? '').trim().slice(0, 200);
	const rawSortOrder = formData.get('sort_order');
	let sortOrder = 0;
	if (rawSortOrder !== null) {
		if (typeof rawSortOrder !== 'string') {
			return new Response(
				JSON.stringify({ error: 'Field sort_order harus berupa integer non-negatif.' }),
				{ status: 400, headers },
			);
		}
		const trimmedSort = rawSortOrder.trim();
		if (trimmedSort !== '') {
			if (!/^-?\d+$/.test(trimmedSort)) {
				return new Response(
					JSON.stringify({ error: 'Field sort_order harus berupa integer non-negatif.' }),
					{ status: 400, headers },
				);
			}
			const parsedSortOrder = Number.parseInt(trimmedSort, 10);
			if (!Number.isSafeInteger(parsedSortOrder) || parsedSortOrder < 0) {
				return new Response(
					JSON.stringify({ error: 'Field sort_order harus bernilai minimal 0.' }),
					{ status: 400, headers },
				);
			}
			sortOrder = parsedSortOrder;
		}
	}

	const storagePath = generateProjectImageStoragePath(projectId, kind, fileResult.ext);
	const fileBuffer = await fileResult.file.arrayBuffer();

	const { error: uploadError } = await auth.supabase.storage
		.from(BUCKET)
		.upload(storagePath, fileBuffer, {
			contentType: fileResult.mime,
			upsert: false,
		});

	if (uploadError) {
		return new Response(JSON.stringify({ error: 'Gagal mengunggah gambar ke Storage.' }), {
			status: 500,
			headers,
		});
	}

	const { data: publicUrlData } = await auth.supabase.storage.from(BUCKET).createSignedUrl(storagePath, 600);
	const publicUrl = publicUrlData?.signedUrl ?? null;

	if (kind === 'main') {
		const oldPath = (project as { preview_image_path: string | null }).preview_image_path;

		const { error: updateError } = await auth.supabase
			.from('projects')
			.update({ preview_image_path: storagePath })
			.eq('id', projectId);

		if (updateError) {
			await auth.supabase.storage.from(BUCKET).remove([storagePath]);
			return new Response(JSON.stringify({ error: 'Gagal menyimpan path gambar utama.' }), {
				status: 500,
				headers,
			});
		}

		let storageCleanupWarning: string | null = null;
		if (isManagedProjectImagePath(projectId, oldPath)) {
			const { error: removeOldError } = await auth.supabase.storage
				.from(BUCKET)
				.remove([oldPath]);
			if (removeOldError) {
				storageCleanupWarning = 'Gambar utama lama gagal dihapus dari Storage.';
			}
		}

		return new Response(
			JSON.stringify({
				ok: true,
				kind: 'main',
				path: storagePath,
				publicUrl,
				...(storageCleanupWarning ? { warning: storageCleanupWarning } : {}),
			}),
			{ status: 200, headers },
		);
	}

	const { data: inserted, error: insertError } = await auth.supabase
		.from('project_images')
		.insert({
			project_id: projectId,
			storage_path: storagePath,
			alt_text: altText,
			sort_order: sortOrder,
		})
		.select()
		.single();

	if (insertError || !inserted) {
		await auth.supabase.storage.from(BUCKET).remove([storagePath]);
		return new Response(JSON.stringify({ error: 'Gagal menyimpan metadata gambar gallery.' }), {
			status: 500,
			headers,
		});
	}

	return new Response(
		JSON.stringify({
			ok: true,
			kind: 'gallery',
			image: { ...inserted, publicUrl },
		}),
		{ status: 201, headers },
	);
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

	const projectId = params.id;
	if (!isValidUuid(projectId)) {
		return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	let body: Record<string, unknown>;
	try {
		const raw = await request.json();
		if (!raw || typeof raw !== 'object') {
			return new Response(JSON.stringify({ error: 'Payload tidak valid.' }), {
				status: 400,
				headers,
			});
		}
		body = raw as Record<string, unknown>;
	} catch {
		return new Response(JSON.stringify({ error: 'Body JSON tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const kind = body.kind;
	if (kind !== 'main' && kind !== 'gallery') {
		return new Response(
			JSON.stringify({ error: 'Field kind harus bernilai main atau gallery.' }),
			{ status: 400, headers },
		);
	}

	if (kind === 'main') {
		const { data: project, error: fetchError } = await auth.supabase
			.from('projects')
			.select('id, preview_image_path')
			.eq('id', projectId)
			.maybeSingle();

		if (fetchError || !project) {
			return new Response(JSON.stringify({ error: 'Project tidak ditemukan.' }), {
				status: 404,
				headers,
			});
		}

		const oldPath = (project as { preview_image_path: string | null }).preview_image_path;

		const { error: updateError } = await auth.supabase
			.from('projects')
			.update({ preview_image_path: null })
			.eq('id', projectId);

		if (updateError) {
			return new Response(JSON.stringify({ error: 'Gagal menghapus path gambar utama.' }), {
				status: 500,
				headers,
			});
		}

		let warning: string | null = null;
		if (isManagedProjectImagePath(projectId, oldPath)) {
			const { error: removeError } = await auth.supabase.storage
				.from(BUCKET)
				.remove([oldPath]);
			if (removeError) {
				warning = 'File gambar utama gagal dihapus dari Storage.';
			}
		}

		return new Response(
			JSON.stringify({ ok: true, kind: 'main', ...(warning ? { warning } : {}) }),
			{ status: 200, headers },
		);
	}

	const imageId = typeof body.imageId === 'string' ? body.imageId : undefined;
	if (!isValidUuid(imageId)) {
		return new Response(JSON.stringify({ error: 'ID gambar gallery tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const { data: imageRow, error: fetchImgError } = await auth.supabase
		.from('project_images')
		.select('id, storage_path')
		.eq('id', imageId)
		.eq('project_id', projectId)
		.maybeSingle();

	if (fetchImgError || !imageRow) {
		return new Response(JSON.stringify({ error: 'Gambar gallery tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	const { error: deleteImgError } = await auth.supabase
		.from('project_images')
		.delete()
		.eq('id', imageId)
		.eq('project_id', projectId);

	if (deleteImgError) {
		return new Response(JSON.stringify({ error: 'Gagal menghapus metadata gambar gallery.' }), {
			status: 500,
			headers,
		});
	}

	let warning: string | null = null;
	const storagePath = (imageRow as { storage_path: string }).storage_path;
	if (isManagedProjectImagePath(projectId, storagePath)) {
		const { error: removeError } = await auth.supabase.storage
			.from(BUCKET)
			.remove([storagePath]);
		if (removeError) {
			warning = 'File gambar gallery gagal dihapus dari Storage.';
		}
	}

	return new Response(
		JSON.stringify({ ok: true, kind: 'gallery', imageId, ...(warning ? { warning } : {}) }),
		{ status: 200, headers },
	);
};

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

	const projectId = params.id;
	if (!isValidUuid(projectId)) {
		return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	let body: Record<string, unknown>;
	try {
		const raw = await request.json();
		if (!raw || typeof raw !== 'object') {
			return new Response(JSON.stringify({ error: 'Payload tidak valid.' }), {
				status: 400,
				headers,
			});
		}
		body = raw as Record<string, unknown>;
	} catch {
		return new Response(JSON.stringify({ error: 'Body JSON tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const imageId = typeof body.imageId === 'string' ? body.imageId : undefined;
	if (!isValidUuid(imageId)) {
		return new Response(JSON.stringify({ error: 'ID gambar gallery tidak valid.' }), {
			status: 400,
			headers,
		});
	}

	const updates: { sort_order?: number; alt_text?: string } = {};

	if (body.sort_order !== undefined) {
		if (
			typeof body.sort_order !== 'number' ||
			!Number.isSafeInteger(body.sort_order) ||
			body.sort_order < 0
		) {
			return new Response(
				JSON.stringify({ error: 'Field sort_order harus berupa integer non-negatif.' }),
				{ status: 400, headers },
			);
		}
		updates.sort_order = body.sort_order;
	}

	if (body.alt_text !== undefined) {
		if (typeof body.alt_text !== 'string') {
			return new Response(JSON.stringify({ error: 'Field alt_text harus berupa string.' }), {
				status: 400,
				headers,
			});
		}
		const trimmedAlt = body.alt_text.trim();
		if (trimmedAlt.length > 200) {
			return new Response(
				JSON.stringify({ error: 'Field alt_text maksimal 200 karakter.' }),
				{ status: 400, headers },
			);
		}
		updates.alt_text = trimmedAlt;
	}

	if (updates.sort_order === undefined && updates.alt_text === undefined) {
		return new Response(
			JSON.stringify({ error: 'Minimal satu field (sort_order atau alt_text) harus diisi.' }),
			{ status: 400, headers },
		);
	}

	const { data, error } = await auth.supabase
		.from('project_images')
		.update(updates)
		.eq('id', imageId)
		.eq('project_id', projectId)
		.select()
		.maybeSingle();

	if (error) {
		return new Response(JSON.stringify({ error: 'Gagal memperbarui gambar gallery.' }), {
			status: 500,
			headers,
		});
	}

	if (!data) {
		return new Response(JSON.stringify({ error: 'Gambar gallery tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true, image: data }), { status: 200, headers });
};
