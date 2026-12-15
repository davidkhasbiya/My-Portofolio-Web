export interface CertificateRecord {
	id: string;
	title: string;
	issuer: string;
	year: string;
	category: 'competition' | 'certification';
	pdf_path: string;
	description: string | null;
	status: 'draft' | 'published';
	created_at: string;
	updated_at: string;
}

export interface CertificateMetadataInput {
	title: string;
	issuer: string;
	year: string;
	category: 'competition' | 'certification';
	description: string | null;
	status: 'draft' | 'published';
}

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB (matches portfolio-media bucket limit)
const YEAR_REGEX = /^\d{4}$/;

export function validateCertificateMetadata(
	formData: FormData,
): { ok: true; data: CertificateMetadataInput } | { ok: false; errors: Record<string, string> } {
	const errors: Record<string, string> = {};

	const title = String(formData.get('title') ?? '').trim();
	if (!title) errors.title = 'Judul sertifikat wajib diisi.';
	else if (title.length > 150) errors.title = 'Judul maksimal 150 karakter.';

	const issuer = String(formData.get('issuer') ?? '').trim();
	if (!issuer) errors.issuer = 'Penerbit (issuer) wajib diisi.';
	else if (issuer.length > 120) errors.issuer = 'Penerbit maksimal 120 karakter.';

	const year = String(formData.get('year') ?? '').trim();
	if (!YEAR_REGEX.test(year)) errors.year = 'Tahun harus 4 digit angka (mis. 2026).';

	const rawCat = String(formData.get('category') ?? '');
	const category =
		rawCat === 'competition' || rawCat === 'certification' ? rawCat : null;
	if (!category) errors.category = 'Kategori harus competition atau certification.';

	const rawDesc = String(formData.get('description') ?? '').trim();
	const description = rawDesc ? rawDesc : null;
	if (description && description.length > 500) {
		errors.description = 'Deskripsi maksimal 500 karakter.';
	}

	const rawStatus = String(formData.get('status') ?? '');
	const status = rawStatus === 'published' ? 'published' : rawStatus === 'draft' ? 'draft' : null;
	if (!status) errors.status = 'Status harus draft atau published.';

	if (Object.keys(errors).length > 0 || !category || !status) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		data: { title, issuer, year, category, description, status },
	};
}

export async function validatePdfFile(
	file: unknown,
): Promise<{ ok: true; file: File } | { ok: false; error: string }> {
	if (!(file instanceof File) || file.size === 0) {
		return { ok: false, error: 'File PDF wajib diunggah.' };
	}

	if (file.size > MAX_PDF_BYTES) {
		return { ok: false, error: 'Ukuran file PDF maksimal 5 MB.' };
	}

	const lowerName = file.name.toLowerCase();
	if (!lowerName.endsWith('.pdf')) {
		return { ok: false, error: 'Ekstensi file harus .pdf.' };
	}

	if (file.type && file.type !== 'application/pdf') {
		return { ok: false, error: 'Tipe MIME file harus application/pdf.' };
	}

	// Verify PDF magic bytes (%PDF-)
	const headerBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
	const signature = String.fromCharCode(...headerBytes);
	if (signature !== '%PDF-') {
		return { ok: false, error: 'File tidak memiliki signature PDF yang valid.' };
	}

	return { ok: true, file };
}

export function generateCertificateStoragePath(): string {
	return `certificates/${crypto.randomUUID()}.pdf`;
}

export function isManagedCertificatePath(path: string | null | undefined): path is string {
	return typeof path === 'string' && path.startsWith('certificates/') && path.endsWith('.pdf');
}
