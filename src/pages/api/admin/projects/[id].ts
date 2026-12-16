import type { APIRoute } from 'astro';
import { applyPrivateNoStoreHeaders, requireAdmin } from '../../../../lib/auth/require-admin';
import {
	isManagedProjectImagePath,
	isSameOriginRequest,
	isValidUuid,
	validateProjectPayload,
} from '../../../../lib/validation/projects';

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
		return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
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

	const validation = validateProjectPayload(rawBody);
	if (!validation.ok) {
		return new Response(
			JSON.stringify({ error: 'Validasi gagal.', errors: validation.errors }),
			{ status: 400, headers },
		);
	}

	const { data, error } = await auth.supabase
		.from('projects')
		.update(validation.data)
		.eq('id', params.id)
		.select()
		.maybeSingle();

	if (error) {
		const status = error.code === '23505' ? 409 : 500;
		const message =
			error.code === '23505'
				? 'Slug sudah digunakan oleh project lain.'
				: 'Gagal memperbarui project.';
		return new Response(JSON.stringify({ error: message }), { status, headers });
	}

	if (!data) {
		return new Response(JSON.stringify({ error: 'Project tidak ditemukan.' }), {
			status: 404,
			headers,
		});
	}

	return new Response(JSON.stringify({ ok: true, project: data }), { status: 200, headers });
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

	const { data: existingProject } = await auth.supabase
		.from('projects')
		.select('preview_image_path')
		.eq('id', projectId)
		.maybeSingle();

	const { data: galleryRows } = await auth.supabase
		.from('project_images')
		.select('storage_path')
		.eq('project_id', projectId);

	const { error } = await auth.supabase.from('projects').delete().eq('id', projectId);

	if (error) {
		return new Response(JSON.stringify({ error: 'Gagal menghapus project.' }), {
			status: 500,
			headers,
		});
	}

	const pathsToDelete: string[] = [];
	const mainPath = (existingProject as { preview_image_path?: string | null } | null)
		?.preview_image_path;
	if (isManagedProjectImagePath(projectId, mainPath)) {
		pathsToDelete.push(mainPath);
	}
	if (Array.isArray(galleryRows)) {
		for (const row of galleryRows as Array<{ storage_path?: string | null }>) {
			if (isManagedProjectImagePath(projectId, row.storage_path)) {
				pathsToDelete.push(row.storage_path);
			}
		}
	}

	let storageCleanupWarning: string | null = null;
	if (pathsToDelete.length > 0) {
		const { error: storageError } = await auth.supabase.storage
			.from('portfolio-media')
			.remove(pathsToDelete);
		if (storageError) {
			storageCleanupWarning = 'Sebagian file gambar project gagal dihapus dari Storage.';
		}
	}

	return new Response(
		JSON.stringify({
			ok: true,
			...(storageCleanupWarning ? { warning: storageCleanupWarning } : {}),
		}),
		{ status: 200, headers },
	);
};
