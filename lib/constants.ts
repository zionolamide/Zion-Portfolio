import type { FilterKey, PortfolioCategory } from './types';

export const PORTFOLIO_CATEGORIES: Record<PortfolioCategory, string> = {
  web: 'Website / Web app',
  github: 'GitHub / Code',
  graphics: 'Graphic design',
  video_social: 'Video & social media',
  va: 'Virtual assistance',
  writing: 'Writing',
};

export const CATEGORY_KEYS = Object.keys(PORTFOLIO_CATEGORIES) as PortfolioCategory[];

export function categoryLabel(category: string): string {
  return PORTFOLIO_CATEGORIES[category as PortfolioCategory] ?? category;
}

export interface FilterDefinition {
  key: FilterKey;
  short: string;
  label: string;
  group: 'web' | 'graphics' | 'video-social' | 'va-writing' | null;
}

export const FILTER_DEFINITIONS: FilterDefinition[] = [
  { key: 'all', short: 'All', label: 'All work', group: null },
  { key: 'web', short: 'Web Development', label: 'Web Development', group: 'web' },
  { key: 'graphics', short: 'Digital Design', label: 'Digital Design', group: 'graphics' },
  { key: 'video-social', short: 'Video & Social', label: 'Video & Social', group: 'video-social' },
  { key: 'va-writing', short: 'VA & Writing', label: 'VA & Writing', group: 'va-writing' },
];

export const FILTER_KEYS = FILTER_DEFINITIONS.map((item) => item.key);

export const SERVICE_ICONS = ['layout', 'code', 'wrench', 'palette', 'film', 'megaphone', 'clipboard'];
