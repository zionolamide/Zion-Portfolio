'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { uploadImageToStorage } from '@/lib/media';
import { CATEGORY_KEYS } from '@/lib/constants';
import { hasSupabaseEnv } from '@/lib/supabase/env';
import { createServerSupabase } from '@/lib/supabase/server';
import type { PortfolioCategory, PortfolioItem, Profile } from '@/lib/types';
import {
  isSafeHttpUrl,
  isValidEmail,
  normalizeHttpUrl,
  withQueryParam,
} from '@/lib/utils';

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function checkbox(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === 'on' || value === '1' || value === 'true';
}

function integer(formData: FormData, key: string): number {
  const value = Number.parseInt(field(formData, key), 10);
  return Number.isFinite(value) ? value : 0;
}

function fileField(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

function fail(path: string, message: string): never {
  redirect(withQueryParam(path, 'error', message));
}

function succeed(path: string, notice: string): never {
  redirect(withQueryParam(path, 'notice', notice));
}

function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}

function safeReturnPath(value: string, fallback: string, prefix: string): string {
  if (!value || /[\r\n]/.test(value) || !value.startsWith(prefix) || value.startsWith('//')) {
    return fallback;
  }
  return value;
}

function isAllowedMediaPath(value: string): boolean {
  return (
    isSafeHttpUrl(value) ||
    /^assets\/(pictures|graphics|va|previews)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|svg)$/i.test(
      value,
    )
  );
}

/* --------------------------------------------------------------------------
 * Auth
 * ----------------------------------------------------------------------- */

export async function logoutAction(): Promise<void> {
  if (hasSupabaseEnv()) {
    try {
      const supabase = await createServerSupabase();
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }
  redirect('/admin/login');
}

export async function updatePasswordAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/account';
  const password = field(formData, 'new_password');
  const confirmation = field(formData, 'confirm_password');

  if (password.length < 10) {
    fail(path, 'The new password must be at least 10 characters long.');
  }
  if (password !== confirmation) {
    fail(path, 'The new password and confirmation do not match.');
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    fail(path, errorMessage(error, 'Could not update the password.'));
  }

  succeed(path, 'password-updated');
}

/* --------------------------------------------------------------------------
 * Profile (hero / about / contact)
 * ----------------------------------------------------------------------- */

export async function saveProfileAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/content';

  const currentRes = await supabase.from('profile').select('*').eq('id', 1).maybeSingle();
  const current = currentRes.data as Profile | null;
  if (currentRes.error || !current) {
    fail(path, currentRes.error?.message || 'Profile row is missing. Run supabase/seed.sql.');
  }

  const input = {
    full_name: field(formData, 'full_name'),
    roles: field(formData, 'roles'),
    hero_description: field(formData, 'hero_description'),
    location: field(formData, 'location'),
    email: field(formData, 'email'),
    phone: field(formData, 'phone'),
    linkedin_url: normalizeHttpUrl(field(formData, 'linkedin_url')),
    github_url: normalizeHttpUrl(field(formData, 'github_url')),
    about_degree: field(formData, 'about_degree'),
    about_experience: field(formData, 'about_experience'),
    about_projects: field(formData, 'about_projects'),
    about_languages: field(formData, 'about_languages'),
    about_availability: field(formData, 'about_availability'),
    about_body: field(formData, 'about_body'),
  };

  const required: Array<[keyof typeof input, string]> = [
    ['full_name', 'Full name'],
    ['roles', 'Roles line'],
    ['hero_description', 'Hero description'],
    ['location', 'Location'],
    ['phone', 'Phone number'],
    ['about_body', 'About text'],
  ];
  for (const [key, label] of required) {
    if (!input[key]) fail(path, `${label} is required.`);
  }
  if (!isValidEmail(input.email)) fail(path, 'Enter a valid contact email address.');
  if (input.linkedin_url && !isSafeHttpUrl(input.linkedin_url)) {
    fail(path, 'The LinkedIn URL is not valid.');
  }
  if (input.github_url && !isSafeHttpUrl(input.github_url)) {
    fail(path, 'The GitHub URL is not valid.');
  }

  let heroImage = checkbox(formData, 'remove_hero_image') ? '' : current.hero_image;
  let aboutImage = checkbox(formData, 'remove_about_image') ? '' : current.about_image;

  try {
    const heroFile = fileField(formData, 'hero_image_file');
    if (heroFile) heroImage = await uploadImageToStorage(supabase, heroFile, 'pictures');
    const aboutFile = fileField(formData, 'about_image_file');
    if (aboutFile) aboutImage = await uploadImageToStorage(supabase, aboutFile, 'pictures');
  } catch (error) {
    fail(path, errorMessage(error, 'Image upload failed.'));
  }

  const { error } = await supabase
    .from('profile')
    .update({
      ...input,
      hero_image: heroImage,
      about_image: aboutImage,
    })
    .eq('id', 1);
  if (error) fail(path, error.message);

  revalidatePath('/');
  succeed(path, 'saved');
}

/* --------------------------------------------------------------------------
 * Skills
 * ----------------------------------------------------------------------- */

export async function saveSkillGroupAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/skills';
  const id = integer(formData, 'id');
  const title = field(formData, 'title');
  const sortOrder = integer(formData, 'sort_order');
  const items = Array.from(
    new Set(
      field(formData, 'items')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  );

  if (!title || items.length === 0) {
    fail(path, 'A skill group needs a title and at least one item.');
  }
  if (title.length > 120) {
    fail(path, 'Skill group title must be 120 characters or fewer.');
  }

  const payload = { title, items: items.join('\n'), sort_order: sortOrder };
  const { error } =
    id > 0
      ? await supabase.from('skill_groups').update(payload).eq('id', id)
      : await supabase.from('skill_groups').insert(payload);
  if (error) fail(path, error.message);

  revalidatePath('/');
  succeed(path, 'saved');
}

export async function deleteSkillGroupAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/skills';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('skill_groups').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Services
 * ----------------------------------------------------------------------- */

export async function saveServiceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const formPath = id > 0 ? `/admin/services?edit=${id}` : '/admin/services?new=1';

  const title = field(formData, 'title');
  const description = field(formData, 'description');
  const sortOrder = integer(formData, 'sort_order');
  const isVisible = checkbox(formData, 'is_visible');

  if (!title || !description) {
    fail(formPath, 'A service needs both a title and a description.');
  }

  const payload = { title, description, sort_order: sortOrder, is_visible: isVisible };
  const { error } =
    id > 0
      ? await supabase.from('services').update(payload).eq('id', id)
      : await supabase.from('services').insert(payload);
  if (error) fail(formPath, error.message);

  revalidatePath('/');
  succeed('/admin/services', 'saved');
}

export async function deleteServiceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/services';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Experience
 * ----------------------------------------------------------------------- */

export async function saveExperienceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const formPath = id > 0 ? `/admin/experience?edit=${id}` : '/admin/experience?new=1';

  const roleTitle = field(formData, 'role_title');
  const company = field(formData, 'company');
  const periodLabel = field(formData, 'period_label');
  const description = field(formData, 'description');
  const sortOrder = integer(formData, 'sort_order');

  if (!roleTitle || !company || !description) {
    fail(formPath, 'Role, company and description are required.');
  }

  const payload = {
    role_title: roleTitle,
    company,
    period_label: periodLabel,
    description,
    sort_order: sortOrder,
  };
  const { error } =
    id > 0
      ? await supabase.from('experiences').update(payload).eq('id', id)
      : await supabase.from('experiences').insert(payload);
  if (error) fail(formPath, error.message);

  revalidatePath('/');
  succeed('/admin/experience', 'saved');
}

export async function deleteExperienceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/experience';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('experiences').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Education
 * ----------------------------------------------------------------------- */

export async function saveEducationAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const formPath = id > 0 ? `/admin/education?edit=${id}` : '/admin/education?new=1';

  const degree = field(formData, 'degree');
  const institution = field(formData, 'institution');
  const periodLabel = field(formData, 'period_label');
  const details = field(formData, 'details');
  const sortOrder = integer(formData, 'sort_order');

  if (!degree || !institution) {
    fail(formPath, 'Degree and institution are required.');
  }

  const payload = {
    degree,
    institution,
    period_label: periodLabel,
    details,
    sort_order: sortOrder,
  };
  const { error } =
    id > 0
      ? await supabase.from('education').update(payload).eq('id', id)
      : await supabase.from('education').insert(payload);
  if (error) fail(formPath, error.message);

  revalidatePath('/');
  succeed('/admin/education', 'saved');
}

export async function deleteEducationAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/education';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('education').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Portfolio
 * ----------------------------------------------------------------------- */

export async function savePortfolioItemAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const formPath = id > 0 ? `/admin/portfolio/${id}` : '/admin/portfolio/new';

  const title = field(formData, 'title');
  const category = field(formData, 'category');
  const description = field(formData, 'description');
  const url = normalizeHttpUrl(field(formData, 'url'));
  const tags = field(formData, 'tags');
  const sortOrder = integer(formData, 'sort_order');
  const isFeatured = checkbox(formData, 'is_featured');
  const isVisible = checkbox(formData, 'is_visible');
  const needsUrl = checkbox(formData, 'needs_url');

  if (!CATEGORY_KEYS.includes(category as PortfolioCategory)) {
    fail(formPath, 'Choose a valid category.');
  }
  if (!title) fail(formPath, 'Title is required.');
  if (title.length > 200) fail(formPath, 'Title must be 200 characters or fewer.');
  if (url && !isSafeHttpUrl(url)) fail(formPath, 'Enter a valid http(s) URL, or leave it empty.');
  if (url.length > 500) fail(formPath, 'URL must be 500 characters or fewer.');
  if (tags.length > 255) fail(formPath, 'Tags must be 255 characters or fewer.');
  if (description.length > 10000) fail(formPath, 'Description is too long.');

  let existing: PortfolioItem | null = null;
  if (id > 0) {
    const existingRes = await supabase.from('portfolio_items').select('*').eq('id', id).maybeSingle();
    if (existingRes.error || !existingRes.data) {
      fail(formPath, 'That portfolio item could not be found.');
    }
    existing = existingRes.data as PortfolioItem;
  }

  let mediaPath: string | null = existing?.media_path ?? null;
  const postedMedia = field(formData, 'existing_media');
  if (postedMedia && isAllowedMediaPath(postedMedia)) {
    mediaPath = postedMedia;
  }
  if (checkbox(formData, 'remove_media')) {
    mediaPath = null;
  }

  const imageFile = fileField(formData, 'image');
  if (imageFile) {
    const folder = category === 'graphics' ? 'graphics' : category === 'va' ? 'va' : 'previews';
    try {
      mediaPath = await uploadImageToStorage(supabase, imageFile, folder);
    } catch (error) {
      fail(formPath, errorMessage(error, 'Image upload failed.'));
    }
  }

  const payload = {
    title,
    category,
    description: description || null,
    url: url || null,
    media_path: mediaPath,
    tags: tags || null,
    is_featured: isFeatured,
    is_visible: isVisible,
    needs_url: needsUrl,
    sort_order: sortOrder,
  };

  const { error } =
    id > 0
      ? await supabase.from('portfolio_items').update(payload).eq('id', id)
      : await supabase.from('portfolio_items').insert(payload);
  if (error) fail(formPath, error.message);

  revalidatePath('/');
  const listPath = `/admin/portfolio?category=${encodeURIComponent(category)}&visibility=all`;
  succeed(listPath, id > 0 ? 'updated' : 'created');
}

export async function togglePortfolioItemAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const returnTo = safeReturnPath(
    field(formData, 'return_to'),
    '/admin/portfolio',
    '/admin/portfolio',
  );
  if (!id) fail(returnTo, 'That portfolio item could not be found.');

  const currentRes = await supabase
    .from('portfolio_items')
    .select('is_visible')
    .eq('id', id)
    .maybeSingle();
  if (currentRes.error || !currentRes.data) {
    fail(returnTo, 'That portfolio item could not be found.');
  }

  const nextVisible = !(currentRes.data as { is_visible: boolean }).is_visible;
  const { error } = await supabase
    .from('portfolio_items')
    .update({ is_visible: nextVisible })
    .eq('id', id);
  if (error) fail(returnTo, error.message);

  revalidatePath('/');
  succeed(returnTo, nextVisible ? 'shown' : 'hidden');
}

export async function deletePortfolioItemAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const returnTo = safeReturnPath(
    field(formData, 'return_to'),
    '/admin/portfolio',
    '/admin/portfolio',
  );
  if (id > 0) {
    const { error } = await supabase.from('portfolio_items').delete().eq('id', id);
    if (error) fail(returnTo, error.message);
  }
  revalidatePath('/');
  succeed(returnTo, 'deleted');
}

/* --------------------------------------------------------------------------
 * Inquiries
 * ----------------------------------------------------------------------- */

export async function setInquiryReadAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const returnTo = safeReturnPath(
    field(formData, 'return_to'),
    '/admin/inquiries',
    '/admin/inquiries',
  );
  const read = field(formData, 'read') === '1';
  if (!id) fail(returnTo, 'That inquiry could not be found.');

  const { error } = await supabase.from('inquiries').update({ is_read: read }).eq('id', id);
  if (error) fail(returnTo, error.message);

  succeed(returnTo, read ? 'read' : 'unread');
}

export async function markAllInquiriesReadAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const returnTo = safeReturnPath(
    field(formData, 'return_to'),
    '/admin/inquiries',
    '/admin/inquiries',
  );
  const { error } = await supabase.from('inquiries').update({ is_read: true }).eq('is_read', false);
  if (error) fail(returnTo, error.message);

  succeed(returnTo, 'all-read');
}

export async function deleteInquiryAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const returnTo = safeReturnPath(
    field(formData, 'return_to'),
    '/admin/inquiries',
    '/admin/inquiries',
  );
  if (id > 0) {
    const { error } = await supabase.from('inquiries').delete().eq('id', id);
    if (error) fail(returnTo, error.message);
  }
  succeed(returnTo, 'deleted');
}
