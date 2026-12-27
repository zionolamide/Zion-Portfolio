export type PortfolioCategory =
  | 'web'
  | 'github'
  | 'graphics'
  | 'video_social'
  | 'va'
  | 'writing';

export type FilterKey = 'all' | 'web' | 'graphics' | 'video-social' | 'va-writing';

export type ProfileSectionKey = 'hero' | 'about' | 'contact';

/** Raw row from public.profile_sections */
export interface ProfileSectionRow {
  id: number;
  section_key: ProfileSectionKey;
  title: string;
  subtitle: string;
  body: string;
  details: Record<string, unknown> | null;
  is_visible: boolean;
  sort_order: number;
}

/** Raw row from public.skills (one row per skill) */
export interface SkillRow {
  id: number;
  category: string;
  name: string;
  sort_order: number;
  is_visible: boolean;
}

/**
 * Normalised profile used by the public components (derived from
 * profile_sections so the design/templates stay simple).
 */
export interface Profile {
  id: number;
  full_name: string;
  roles: string;
  hero_description: string;
  location: string;
  email: string;
  phone: string;
  linkedin_url: string;
  github_url: string;
  hero_image: string;
  about_image: string;
  about_degree: string;
  about_experience: string;
  about_projects: string;
  about_languages: string;
  about_availability: string;
  about_body: string;
  about_heading: string;
  contact_heading: string;
  contact_subtext: string;
}

/** Grouped skill shape consumed by the public Skills section */
export interface SkillGroup {
  id: number;
  title: string;
  items: string;
  sort_order: number;
}

export interface Service {
  id: number;
  title: string;
  description: string;
  sort_order: number;
  is_visible: boolean;
}

export interface Experience {
  id: number;
  role_title: string;
  company: string;
  period_label: string;
  description: string;
  sort_order: number;
  is_visible: boolean;
}

export interface Education {
  id: number;
  degree: string;
  institution: string;
  period_label: string;
  details: string;
  sort_order: number;
  is_visible: boolean;
}

export interface PortfolioItem {
  id: number;
  title: string;
  category: PortfolioCategory;
  description: string | null;
  url: string | null;
  media_path: string | null;
  tags: string | null;
  is_featured: boolean;
  is_visible: boolean;
  needs_url: boolean;
  sort_order: number;
}

export interface Inquiry {
  id: number;
  name: string;
  email: string;
  message: string;
  ip_address: string | null;
  user_agent: string | null;
  is_read: boolean;
  created_at: string;
}

export interface SiteData {
  profile: Profile;
  skill_groups: SkillGroup[];
  services: Service[];
  experiences: Experience[];
  education: Education[];
  portfolio_items: PortfolioItem[];
}

export interface ContactStatus {
  type: 'success' | 'error';
  message: string;
}
