'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { uploadImageToStorage } from '@/lib/media';
import { CATEGORY_KEYS } from '@/lib/constants';
import { hasSupabaseEnv } from '@/lib/supabase/env';
import { createServerSupabase } from '@/lib/supabase/server';
import type { PortfolioCategory, PortfolioItem } from '@/lib/types';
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
 * Profile sections (hero / about / contact) — table: profile_sections
 * ----------------------------------------------------------------------- */

export async function saveProfileSectionAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/content';
  const sectionKey = field(formData, 'section_key');

  if (!['hero', 'about', 'contact'].includes(sectionKey)) {
    fail(path, 'Choose a valid profile section.');
  }

  const existingRes = await supabase
    .from('profile_sections')
    .select('*')
    .eq('section_key', sectionKey)
    .maybeSingle();

  const existing = existingRes.data as
    | { id: number; title: string; subtitle: string; body: string; details: Record<string, unknown> | null }
    | null;
  if (existingRes.error || !existing) {
    fail(path, existingRes.error?.message || 'Profile section is missing. Run supabase/seed.sql.');
  }

  const details: Record<string, unknown> = { ...(existing.details ?? {}) };
  const title = field(formData, 'title');
  const subtitle = field(formData, 'subtitle');
  const body = field(formData, 'body');
  let updates: Record<string, unknown>;

  if (sectionKey === 'hero') {
    const location = field(formData, 'location');
    const email = field(formData, 'email');
    const phone = field(formData, 'phone');
    const linkedinUrl = normalizeHttpUrl(field(formData, 'linkedin_url'));
    const githubUrl = normalizeHttpUrl(field(formData, 'github_url'));

    if (!title) fail(path, 'Full name is required.');
    if (!subtitle) fail(path, 'Roles line is required.');
    if (!body) fail(path, 'Hero description is required.');
    if (!location) fail(path, 'Location is required.');
    if (!phone) fail(path, 'Phone number is required.');
    if (!isValidEmail(email)) fail(path, 'Enter a valid contact email address.');
    if (linkedinUrl && !isSafeHttpUrl(linkedinUrl)) {
      fail(path, 'The LinkedIn URL is not valid.');
    }
    if (githubUrl && !isSafeHttpUrl(githubUrl)) {
      fail(path, 'The GitHub URL is not valid.');
    }

    details.location = location;
    details.email = email;
    details.phone = phone;
    details.linkedin_url = linkedinUrl;
    details.github_url = githubUrl;

    if (checkbox(formData, 'remove_hero_image')) {
      details.hero_image = '';
    }
    try {
      const heroFile = fileField(formData, 'hero_image_file');
      if (heroFile) {
        details.hero_image = await uploadImageToStorage(supabase, heroFile, 'pictures');
      }
    } catch (error) {
      fail(path, errorMessage(error, 'Image upload failed.'));
    }

    updates = { title, subtitle, body, details };
  } else if (sectionKey === 'about') {
    if (!title) fail(path, 'About heading is required.');
    if (!body) fail(path, 'About text is required.');

    details.about_degree = field(formData, 'about_degree');
    details.about_experience = field(formData, 'about_experience');
    details.about_projects = field(formData, 'about_projects');
    details.about_languages = field(formData, 'about_languages');
    details.about_availability = field(formData, 'about_availability');

    if (checkbox(formData, 'remove_about_image')) {
      details.about_image = '';
    }
    try {
      const aboutFile = fileField(formData, 'about_image_file');
      if (aboutFile) {
        details.about_image = await uploadImageToStorage(supabase, aboutFile, 'pictures');
      }
    } catch (error) {
      fail(path, errorMessage(error, 'Image upload failed.'));
    }

    updates = { title, body, details };
  } else {
    if (!title) fail(path, 'Contact heading is required.');
    if (!subtitle) fail(path, 'Contact subheading is required.');
    updates = { title, subtitle };
  }

  const { error } = await supabase
    .from('profile_sections')
    .update(updates)
    .eq('section_key', sectionKey);
  if (error) fail(path, error.message);

  revalidatePath('/');
  succeed(path, 'saved');
}

/* --------------------------------------------------------------------------
 * Skills — table: skills (one row per skill)
 * ----------------------------------------------------------------------- */

export async function saveSkillAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = integer(formData, 'id');
  const formPath = id > 0 ? `/admin/skills?edit=${id}` : '/admin/skills?new=1';

  const category = field(formData, 'category');
  const name = field(formData, 'name');
  const sortOrder = integer(formData, 'sort_order');
  const isVisible = checkbox(formData, 'is_visible');

  if (!category || !name) {
    fail(formPath, 'Category and skill name are required.');
  }
  if (category.length > 120) {
    fail(formPath, 'Category must be 120 characters or fewer.');
  }
  if (name.length > 160) {
    fail(formPath, 'Skill name must be 160 characters or fewer.');
  }

  const payload = { category, name, sort_order: sortOrder, is_visible: isVisible };
  const { error } =
    id > 0
      ? await supabase.from('skills').update(payload).eq('id', id)
      : await supabase.from('skills').insert(payload);
  if (error) {
    fail(
      formPath,
      error.message.toLowerCase().includes('duplicate')
        ? 'That skill already exists in this category.'
        : error.message,
    );
  }

  revalidatePath('/');
  succeed('/admin/skills', id > 0 ? 'saved' : 'created');
}

export async function deleteSkillAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/skills';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('skills').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Services — table: services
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
 * Experience — table: experience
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
  const isVisible = checkbox(formData, 'is_visible');

  if (!roleTitle || !company || !description) {
    fail(formPath, 'Role, company and description are required.');
  }

  const payload = {
    role_title: roleTitle,
    company,
    period_label: periodLabel,
    description,
    sort_order: sortOrder,
    is_visible: isVisible,
  };
  const { error } =
    id > 0
      ? await supabase.from('experience').update(payload).eq('id', id)
      : await supabase.from('experience').insert(payload);
  if (error) fail(formPath, error.message);

  revalidatePath('/');
  succeed('/admin/experience', 'saved');
}

export async function deleteExperienceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const path = '/admin/experience';
  const id = integer(formData, 'id');
  if (id > 0) {
    const { error } = await supabase.from('experience').delete().eq('id', id);
    if (error) fail(path, error.message);
  }
  revalidatePath('/');
  succeed(path, 'deleted');
}

/* --------------------------------------------------------------------------
 * Education — table: education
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
  const isVisible = checkbox(formData, 'is_visible');

  if (!degree || !institution) {
    fail(formPath, 'Degree and institution are required.');
  }

  const payload = {
    degree,
    institution,
    period_label: periodLabel,
    details,
    sort_order: sortOrder,
    is_visible: isVisible,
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
 * Portfolio — table: portfolio_items (+ Storage bucket: portfolio-assets)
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
 * Inquiries — table: inquiries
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
