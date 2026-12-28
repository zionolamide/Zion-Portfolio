import seedJson from '@/data/seed.json';
import { hasSupabaseEnv } from './supabase/env';
import { createPublicSupabase } from './supabase/public';
import type {
  Education,
  EducationRow,
  Experience,
  ExperienceRow,
  PortfolioCategory,
  PortfolioItem,
  PortfolioRow,
  Profile,
  ProfileSectionRow,
  Service,
  SiteData,
  SkillGroup,
  SkillRow,
} from './types';

const DEFAULT_ABOUT_HEADING = 'About Timehin Zion';
const DEFAULT_CONTACT_HEADING = 'Contact';
const DEFAULT_CONTACT_SUBTEXT =
  'Tell me about your website, brand or content goals. I usually reply within one business day.';
const DEFAULT_ROLES = 'Full-Stack Web Developer, Graphic Designer & Content Creator in Lagos';

export const fallbackSiteData = seedJson as unknown as SiteData;

export interface SiteDataResult {
  data: SiteData;
  source: 'supabase' | 'fallback';
  error?: string;
}

function detailString(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
  fallback = '',
): string {
  const value = metadata?.[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

/**
 * Build the normalized Profile from public.profile_sections rows
 * (section_key = 'hero' | 'about' | 'contact').
 */
export function profileFromSections(sections: ProfileSectionRow[]): Profile {
  const hero = sections.find((section) => section.section_key === 'hero');
  const about = sections.find((section) => section.section_key === 'about');
  const contact = sections.find((section) => section.section_key === 'contact');

  const heroMeta = hero?.metadata ?? {};
  const aboutMeta = about?.metadata ?? {};

  return {
    id: 1,
    full_name: hero?.title || 'Timehin Zion',
    roles: detailString(heroMeta, 'roles', DEFAULT_ROLES),
    hero_description: hero?.content || '',
    location: detailString(heroMeta, 'location', 'Lagos, Nigeria (Remote)'),
    email: detailString(heroMeta, 'email'),
    phone: detailString(heroMeta, 'phone'),
    linkedin_url: detailString(heroMeta, 'linkedin_url'),
    github_url: detailString(heroMeta, 'github_url'),
    hero_image: detailString(heroMeta, 'hero_image'),
    about_image: detailString(aboutMeta, 'about_image'),
    about_degree: detailString(aboutMeta, 'about_degree'),
    about_experience: detailString(aboutMeta, 'about_experience'),
    about_projects: detailString(aboutMeta, 'about_projects'),
    about_languages: detailString(aboutMeta, 'about_languages'),
    about_availability: detailString(aboutMeta, 'about_availability'),
    about_body: about?.content || '',
    about_heading: about?.title || DEFAULT_ABOUT_HEADING,
    contact_heading: contact?.title || DEFAULT_CONTACT_HEADING,
    contact_subtext: contact?.content || DEFAULT_CONTACT_SUBTEXT,
  };
}

/** Turn flat public.skills rows into ordered category groups for the UI. */
export function groupSkills(rows: SkillRow[]): SkillGroup[] {
  const groups = new Map<string, SkillGroup & { names: string[] }>();
  for (const row of rows) {
    const category = (row.category ?? '').trim();
    const name = (row.name ?? '').trim();
    if (!category || !name) continue;
    let group = groups.get(category);
    if (!group) {
      group = {
        id: row.id,
        title: category,
        items: '',
        sort_order: row.sort_order ?? 0,
        names: [],
      };
      groups.set(category, group);
    }
    group.names.push(name);
  }
  return Array.from(groups.values()).map((group) => ({
    id: group.id,
    title: group.title,
    items: group.names.join('\n'),
    sort_order: group.sort_order,
  }));
}

export function normalizeExperience(row: ExperienceRow): Experience {
  return {
    id: row.id,
    role_title: row.role ?? '',
    company: row.organization ?? '',
    period_label: row.period ?? '',
    description: row.description ?? '',
    sort_order: row.sort_order ?? 0,
    is_visible: row.is_visible !== false,
  };
}

export function normalizeEducation(row: EducationRow): Education {
  return {
    id: row.id,
    degree: row.qualification ?? '',
    institution: row.institution ?? '',
    period_label: row.period ?? '',
    details: row.description ?? '',
    sort_order: row.sort_order ?? 0,
    is_visible: row.is_visible !== false,
  };
}

export function normalizePortfolioItem(row: PortfolioRow): PortfolioItem {
  return {
    id: row.id,
    title: row.title ?? '',
    category: (row.category ?? 'web') as PortfolioCategory,
    description: row.description ?? null,
    url: row.live_url || row.url || null,
    media_path: row.media_path ?? null,
    tags: Array.isArray(row.tags) ? row.tags.join(', ') : null,
    is_visible: row.is_visible !== false,
    needs_url: row.needs_url === true,
    sort_order: row.sort_order ?? 0,
  };
}

export async function getSiteData(): Promise<SiteDataResult> {
  if (!hasSupabaseEnv()) {
    return {
      data: fallbackSiteData,
      source: 'fallback',
      error: 'Supabase environment variables are not configured.',
    };
  }

  try {
    const supabase = createPublicSupabase();

    const [sectionsRes, skillsRes, servicesRes, experienceRes, educationRes, itemsRes] =
      await Promise.all([
        supabase
          .from('profile_sections')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('skills')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        supabase
          .from('services')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        supabase
          .from('experience')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        supabase
          .from('education')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        supabase
          .from('portfolio_items')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false }),
      ]);

    const firstError =
      sectionsRes.error ||
      skillsRes.error ||
      servicesRes.error ||
      experienceRes.error ||
      educationRes.error ||
      itemsRes.error;
    if (firstError) throw firstError;

    const sections = (sectionsRes.data ?? []) as ProfileSectionRow[];
    if (sections.length === 0) {
      throw new Error('profile_sections is empty. Seed it with supabase/seed.sql.');
    }

    const services = ((servicesRes.data ?? []) as Service[]).map((service) => ({
      ...service,
      description: service.description ?? '',
      is_visible: service.is_visible !== false,
      sort_order: service.sort_order ?? 0,
    }));

    const data: SiteData = {
      profile: profileFromSections(sections),
      skill_groups: groupSkills((skillsRes.data ?? []) as SkillRow[]),
      services,
      experiences: ((experienceRes.data ?? []) as ExperienceRow[]).map(normalizeExperience),
      education: ((educationRes.data ?? []) as EducationRow[]).map(normalizeEducation),
      portfolio_items: ((itemsRes.data ?? []) as PortfolioRow[]).map(normalizePortfolioItem),
    };

    return { data, source: 'supabase' };
  } catch (error) {
    console.error('Failed to load site data from Supabase:', error);
    return {
      data: fallbackSiteData,
      source: 'fallback',
      error: error instanceof Error ? error.message : 'Unknown Supabase error',
    };
  }
}
