import seedJson from '@/data/seed.json';
import { hasSupabaseEnv } from './supabase/env';
import { createPublicSupabase } from './supabase/public';
import type {
  Education,
  Experience,
  PortfolioItem,
  Profile,
  ProfileSectionRow,
  Service,
  SiteData,
  SkillGroup,
  SkillRow,
} from './types';

const DEFAULT_ABOUT_HEADING = 'A developer-designer who sees the whole picture.';
const DEFAULT_CONTACT_HEADING = "Have a project in mind? Let's build something great.";
const DEFAULT_CONTACT_SUBTEXT =
  'Tell me about your website, brand or content goals — I usually reply within one business day.';

/**
 * Committed fallback data (derived shape) used for local previews / first
 * setup when Supabase env vars are missing or unreachable. It contains only
 * seeded/public content — never private drafts.
 */
export const fallbackSiteData = seedJson as unknown as SiteData;

export interface SiteDataResult {
  data: SiteData;
  source: 'supabase' | 'fallback';
  error?: string;
}

function detailString(details: Record<string, unknown> | null | undefined, key: string, fallback = ''): string {
  const value = details?.[key];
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

  const heroDetails = hero?.details ?? {};
  const aboutDetails = about?.details ?? {};

  return {
    id: 1,
    full_name: hero?.title || 'Timehin Zion',
    roles: hero?.subtitle || 'Web Developer, Digital Designer and Content Creator',
    hero_description: hero?.body || '',
    location: detailString(heroDetails, 'location', 'Lagos, Nigeria (Remote)'),
    email: detailString(heroDetails, 'email'),
    phone: detailString(heroDetails, 'phone'),
    linkedin_url: detailString(heroDetails, 'linkedin_url'),
    github_url: detailString(heroDetails, 'github_url'),
    hero_image: detailString(heroDetails, 'hero_image'),
    about_image: detailString(aboutDetails, 'about_image'),
    about_degree: detailString(aboutDetails, 'about_degree'),
    about_experience: detailString(aboutDetails, 'about_experience'),
    about_projects: detailString(aboutDetails, 'about_projects'),
    about_languages: detailString(aboutDetails, 'about_languages'),
    about_availability: detailString(aboutDetails, 'about_availability'),
    about_body: about?.body || '',
    about_heading: about?.title || DEFAULT_ABOUT_HEADING,
    contact_heading: contact?.title || DEFAULT_CONTACT_HEADING,
    contact_subtext: contact?.subtitle || DEFAULT_CONTACT_SUBTEXT,
  };
}

/**
 * Turn flat public.skills rows into ordered category groups for the UI.
 */
export function groupSkills(rows: SkillRow[]): SkillGroup[] {
  const groups = new Map<string, SkillGroup & { names: string[] }>();
  for (const row of rows) {
    const category = row.category.trim();
    const name = row.name.trim();
    if (!category || !name) continue;
    let group = groups.get(category);
    if (!group) {
      group = {
        id: row.id,
        title: category,
        items: '',
        sort_order: row.sort_order,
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
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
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
          .order('id', { ascending: false }),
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
      throw new Error('profile_sections is empty. Run supabase/seed.sql after supabase/schema.sql.');
    }

    const data: SiteData = {
      profile: profileFromSections(sections),
      skill_groups: groupSkills((skillsRes.data ?? []) as SkillRow[]),
      services: (servicesRes.data ?? []) as Service[],
      experiences: (experienceRes.data ?? []) as Experience[],
      education: (educationRes.data ?? []) as Education[],
      portfolio_items: (itemsRes.data ?? []) as PortfolioItem[],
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
