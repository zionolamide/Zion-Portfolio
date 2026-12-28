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
  id: string;
  section_key: ProfileSectionKey;
  title: string | null;
  content: string | null;
  metadata: Record<string, unknown> | null;
  is_visible: boolean;
  sort_order: number;
}

/** Raw row from public.skills */
export interface SkillRow {
  id: string;
  category: string;
  name: string;
  sort_order: number;
  is_visible: boolean;
}

/** Raw row from public.experience */
export interface ExperienceRow {
  id: string;
  role: string;
  organization: string | null;
  period: string | null;
  description: string | null;
  is_visible: boolean;
  sort_order: number;
}

/** Raw row from public.education */
export interface EducationRow {
  id: string;
  qualification: string;
  institution: string | null;
  period: string | null;
  description: string | null;
  is_visible: boolean;
  sort_order: number;
}

/** Raw row from public.portfolio_items */
export interface PortfolioRow {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string | null;
  live_url: string | null;
  url: string | null;
  media_path: string | null;
  tags: string[] | null;
  is_visible: boolean;
  needs_url: boolean;
  sort_order: number;
  created_at?: string;
}

/** Normalised profile consumed by the public components (derived from profile_sections). */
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

/** Grouped skill shape consumed by the public Skills section. */
export interface SkillGroup {
  id: string;
  title: string;
  items: string;
  sort_order: number;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  sort_order: number;
  is_visible: boolean;
}

/** Normalised experience shape consumed by the public Experience section. */
export interface Experience {
  id: string;
  role_title: string;
  company: string;
  period_label: string;
  description: string;
  sort_order: number;
  is_visible: boolean;
}

/** Normalised education shape consumed by the public Education section. */
export interface Education {
  id: string;
  degree: string;
  institution: string;
  period_label: string;
  details: string;
  sort_order: number;
  is_visible: boolean;
}

/** Normalised portfolio item consumed by public and admin views. */
export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string | null;
  url: string | null;
  media_path: string | null;
  tags: string | null;
  is_visible: boolean;
  needs_url: boolean;
  sort_order: number;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  message: string;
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
