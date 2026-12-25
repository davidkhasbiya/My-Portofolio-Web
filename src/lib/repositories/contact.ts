import type { AstroCookies } from 'astro';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '../supabase/server';
import type { ContactProfileInput, ContactProfileRecord } from '../validation/contact';
import { measurePerformance } from '../performance';

export type PublicContact = Omit<
	ContactProfileRecord,
	'id' | 'singleton_key' | 'status' | 'created_at' | 'updated_at'
>;

const CONTACT_FIELDS = 'id, singleton_key, section_label, heading, description, email, email_cta_label, whatsapp_url, github_url, linkedin_url, instagram_url, footer_cta_text, status, created_at, updated_at';
const PUBLIC_CONTACT_FIELDS = 'section_label, heading, description, email, email_cta_label, whatsapp_url, github_url, linkedin_url, instagram_url, footer_cta_text';

function configured(): boolean {
	return Boolean(import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}

export async function getPublishedContact(
	request: Request,
	cookies: AstroCookies,
): Promise<PublicContact | null> {
	if (!configured()) return null;
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await measurePerformance('contact.query', () => supabase
			.from('contact_profiles')
			.select(PUBLIC_CONTACT_FIELDS)
			.eq('singleton_key', 'default')
			.eq('status', 'published')
			.maybeSingle());
		return error || !data ? null : (data as PublicContact);
	} catch {
		return null;
	}
}

export async function getAdminContact(
	request: Request,
	cookies: AstroCookies,
): Promise<ContactProfileRecord | null> {
	if (!configured()) return null;
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const { data, error } = await supabase
			.from('contact_profiles')
			.select(CONTACT_FIELDS)
			.eq('singleton_key', 'default')
			.maybeSingle();
		return error || !data ? null : (data as ContactProfileRecord);
	} catch {
		return null;
	}
}

export async function updateContactProfile(
	request: Request,
	cookies: AstroCookies,
	validatedInput: ContactProfileInput,
) {
	const supabase = createSupabaseServerClient(request, cookies);
	const { data, error } = await supabase
		.from('contact_profiles')
		.update(validatedInput)
		.eq('singleton_key', 'default')
		.select(CONTACT_FIELDS)
		.maybeSingle();

	if (!error && !data) {
		return { data: null, error: new Error('Contact profile singleton tidak ditemukan.') };
	}
	return { data: data as ContactProfileRecord | null, error };
}
