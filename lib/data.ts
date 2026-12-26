import seedJson from '@/data/seed.json';
import { hasSupabaseEnv } from './supabase/env';
import { createPublicSupabase } from './supabase/public';
import type {
  Education,
  Experience,
  PortfolioItem,
  Profile,
  Service,
  SiteData,
  SkillGroup,
} from './types';

/**
 * Committed seed data — mirrors supabase/seed.sql (contains only seeded
 * content, never scanned private flyers). Used as a read-only fallback when
 * Supabase env vars are missing or the database is unreachable, so the
 * public portfolio still renders during local previews / first setup.
 */
export const fallbackSiteData = seedJson as unknown as SiteData;

export interface SiteDataResult {
  data: SiteData;
  source: 'supabase' | 'fallback';
  error?: string;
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

    const [profileRes, skillsRes, servicesRes, experiencesRes, educationRes, itemsRes] =
      await Promise.all([
        supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
        supabase.from('skill_groups').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
        supabase
          .from('services')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        supabase.from('experiences').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
        supabase.from('education').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
        supabase
          .from('portfolio_items')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: false }),
      ]);

    const firstError =
      profileRes.error ||
      skillsRes.error ||
      servicesRes.error ||
      experiencesRes.error ||
      educationRes.error ||
      itemsRes.error;
    if (firstError) throw firstError;
    if (!profileRes.data) throw new Error('Profile row is missing. Run supabase/seed.sql.');

    const data: SiteData = {
      profile: profileRes.data as Profile,
      skill_groups: (skillsRes.data ?? []) as SkillGroup[],
      services: (servicesRes.data ?? []) as Service[],
      experiences: (experiencesRes.data ?? []) as Experience[],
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
