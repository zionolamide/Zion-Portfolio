import type { PortfolioCategory } from './types';

export function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of text.split(/\r\n|\r|\n/)) {
    const trimmed = line.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

export function filterGroup(category: PortfolioCategory | string): string {
  switch (category) {
    case 'web':
    case 'github':
      return 'web';
    case 'graphics':
      return 'graphics';
    case 'video_social':
      return 'video-social';
    case 'va':
    case 'writing':
      return 'va-writing';
    default:
      return 'web';
  }
}

export function linkDomain(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    return host;
  } catch {
    return '';
  }
}

export interface PlatformInfo {
  name: string;
  slug: string;
}

export function linkPlatform(url: string): PlatformInfo {
  const host = linkDomain(url);
  if (host === 'youtu.be' || host.includes('youtube.')) return { name: 'YouTube', slug: 'youtube' };
  if (host.includes('facebook.')) return { name: 'Facebook', slug: 'facebook' };
  if (host.includes('instagram.')) return { name: 'Instagram', slug: 'instagram' };
  if (host === 'x.com' || host.includes('twitter.')) return { name: 'X (Twitter)', slug: 'x' };
  if (host.includes('linkedin.')) return { name: 'LinkedIn', slug: 'linkedin' };
  return { name: 'Website', slug: 'web' };
}

export function platformIconName(slug: string): string {
  switch (slug) {
    case 'youtube':
      return 'youtube';
    case 'facebook':
      return 'facebook';
    case 'instagram':
      return 'instagram';
    case 'x':
      return 'x';
    case 'linkedin':
      return 'linkedin';
    default:
      return 'globe';
  }
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length >= 5 && email.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeHttpUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    return 'https://' + value.replace(/^\/+/, '');
  }
  return value;
}

export function isSafeHttpUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || /[\x00-\x1F\x7F\s]/.test(value)) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.replace(/\.$/, '').toLowerCase();
    if (!host) return false;
    const isIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':');
    const isHostname =
      /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(
        host,
      );
    return isIp || isHostname;
  } catch {
    return false;
  }
}

export function safeUrl(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  return value && isSafeHttpUrl(value) ? value : null;
}

/**
 * Resolves stored media paths:
 * - absolute https URL (Supabase Storage public URL) -> as-is
 * - assets/... (committed in public/assets/) -> /assets/...
 */
export function resolveMediaUrl(mediaPath: string | null | undefined): string | null {
  const value = (mediaPath ?? '').trim();
  if (!value) return null;
  if (isSafeHttpUrl(value)) return value;
  const clean = value.replace(/^\/+/, '');
  if (
    !/^assets\/(pictures|graphics|va|previews)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|svg)$/i.test(
      clean,
    )
  ) {
    return null;
  }
  return '/' + clean.split('/').map(encodeURIComponent).join('/');
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Africa/Lagos',
  }).format(date);
}

export function truncate(text: string | null | undefined, length: number): string {
  const value = (text ?? '').trim();
  if (value.length <= length) return value;
  return value.slice(0, length).trimEnd() + '…';
}

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return 'https://' + vercel.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return 'http://localhost:3000';
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function parseId(value: string | undefined | null): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function withQueryParam(path: string, key: string, value: string): string {
  const [base, rawQuery = ''] = path.split('?');
  const params = new URLSearchParams(rawQuery);
  params.set(key, value);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function firstParam(value: string | string[] | undefined | null): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}
