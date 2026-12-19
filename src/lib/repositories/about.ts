import type { AstroCookies } from 'astro';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '../supabase/server';
import type {
	AboutEducationRecord,
	AboutExperienceRecord,
	AboutInterestRecord,
	AboutJourneyRecord,
	AboutProfileRecord,
	AboutSetupItemRecord,
	AboutSkillGroupRecord,
	AboutSkillRecord,
} from '../validation/about';

export interface PublicAboutSkillGroup extends Pick<AboutSkillGroupRecord, 'id' | 'title' | 'description' | 'sort_order'> {
	skills: Array<Pick<AboutSkillRecord, 'id' | 'name' | 'additional_info' | 'sort_order'>>;
}

export interface PublicAbout {
	profile: Omit<AboutProfileRecord, 'profile_image_path' | 'created_at' | 'updated_at'> & { profile_image_url: string | null };
	journey: AboutJourneyRecord[];
	experiences: AboutExperienceRecord[];
	interests: AboutInterestRecord[];
	skill_groups: PublicAboutSkillGroup[];
	education: AboutEducationRecord[];
	setup_items: AboutSetupItemRecord[];
}

export interface AdminAbout {
	profile: AboutProfileRecord | null;
	journey: AboutJourneyRecord[];
	experiences: AboutExperienceRecord[];
	interests: AboutInterestRecord[];
	skill_groups: AboutSkillGroupRecord[];
	skills: AboutSkillRecord[];
	education: AboutEducationRecord[];
	setup_items: AboutSetupItemRecord[];
}

const PROFILE_FIELDS = 'id, singleton_key, name, headline, short_description, about_me, journey_introduction, interests_introduction, direction_title, direction_description, profile_image_path, status, created_at, updated_at';

function configured(): boolean {
	return Boolean(import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}

async function profileImageUrl(supabase: SupabaseClient, path: string | null): Promise<string | null> {
	if (!path) return null;
	if (path.startsWith('/')) return path;
	const { data, error } = await supabase.storage.from('portfolio-media').createSignedUrl(path, 600);
	return error ? null : data.signedUrl;
}

async function loadProfile(supabase: SupabaseClient, publishedOnly: boolean): Promise<AboutProfileRecord | null> {
	let query = supabase.from('about_profiles').select(PROFILE_FIELDS).eq('singleton_key', 'default').limit(1);
	if (publishedOnly) query = query.eq('status', 'published');
	const { data, error } = await query.maybeSingle();
	return error || !data ? null : (data as AboutProfileRecord);
}

async function loadChildren(supabase: SupabaseClient, profileId: string, publishedOnly: boolean) {
	const visibility = <T extends { eq: (column: string, value: unknown) => T }>(query: T): T =>
		publishedOnly ? query.eq('is_visible', true) : query;
	const [journey, experiences, interests, groups, skills, education, setup] = await Promise.all([
		visibility(supabase.from('about_journey_items').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
		visibility(supabase.from('about_experiences').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
		visibility(supabase.from('about_interests').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
		visibility(supabase.from('about_skill_groups').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
		visibility(supabase.from('about_skills').select('*').order('sort_order').order('created_at')),
		visibility(supabase.from('about_education').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
		visibility(supabase.from('about_setup_items').select('*').eq('profile_id', profileId).order('sort_order').order('created_at')),
	]);
	return {
		journey: (journey.data ?? []) as AboutJourneyRecord[],
		experiences: (experiences.data ?? []) as AboutExperienceRecord[],
		interests: (interests.data ?? []) as AboutInterestRecord[],
		groups: (groups.data ?? []) as AboutSkillGroupRecord[],
		skills: (skills.data ?? []) as AboutSkillRecord[],
		education: (education.data ?? []) as AboutEducationRecord[],
		setup: (setup.data ?? []) as AboutSetupItemRecord[],
	};
}

export async function getPublishedAbout(request: Request, cookies: AstroCookies): Promise<PublicAbout | null> {
	if (!configured()) return null;
	try {
		const supabase = createSupabaseServerClient(request, cookies);
		const profile = await loadProfile(supabase, true);
		if (!profile) return null;
		const children = await loadChildren(supabase, profile.id, true);
		const groups = children.groups.map((group) => ({
			id: group.id,
			title: group.title,
			description: group.description,
			sort_order: group.sort_order,
			skills: children.skills.filter((skill) => skill.group_id === group.id).map(({ id, name, additional_info, sort_order }) => ({ id, name, additional_info, sort_order })),
		}));
		const { profile_image_path: _path, created_at: _created, updated_at: _updated, ...publicProfile } = profile;
		return {
			profile: { ...publicProfile, profile_image_url: await profileImageUrl(supabase, profile.profile_image_path) },
			journey: children.journey,
			experiences: children.experiences,
			interests: children.interests,
			skill_groups: groups,
			education: children.education,
			setup_items: children.setup,
		};
	} catch {
		return null;
	}
}

export async function getAdminAbout(supabase: SupabaseClient): Promise<AdminAbout | null> {
	const profile = await loadProfile(supabase, false);
	if (!profile) return null;
	const children = await loadChildren(supabase, profile.id, false);
	return { profile, journey: children.journey, experiences: children.experiences, interests: children.interests, skill_groups: children.groups, skills: children.skills, education: children.education, setup_items: children.setup };
}

type ChildTable = 'about_journey_items' | 'about_experiences' | 'about_interests' | 'about_skill_groups' | 'about_skills' | 'about_education' | 'about_setup_items';

export async function getAdminAboutItem(supabase: SupabaseClient, table: ChildTable, id: string) {
	const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
	return error || !data ? null : data;
}

export async function createAboutItem(supabase: SupabaseClient, table: ChildTable, input: Record<string, unknown>) {
	const { data, error } = await supabase.from(table).insert(input).select().single();
	return { data, error };
}

export async function updateAboutItem(supabase: SupabaseClient, table: ChildTable, id: string, input: Record<string, unknown>) {
	const { data, error } = await supabase.from(table).update(input).eq('id', id).select().maybeSingle();
	return { data, error };
}

export async function deleteAboutItem(supabase: SupabaseClient, table: ChildTable, id: string) {
	return supabase.from(table).delete().eq('id', id);
}

export async function updateAboutProfile(supabase: SupabaseClient, input: Record<string, unknown>) {
	const { data, error } = await supabase.from('about_profiles').update(input).eq('singleton_key', 'default').select().maybeSingle();
	return { data, error };
}
