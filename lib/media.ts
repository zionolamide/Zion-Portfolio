import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import type { SupabaseClient } from '@supabase/supabase-js';
import { slugify } from './utils';

const BUCKET = 'portfolio-assets';
const FOLDERS = new Set(['pictures', 'graphics', 'va', 'previews']);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

function hasValidSignature(buffer: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') {
    return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buffer.length > 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      buffer.length > 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

/**
 * Validate + optimise an uploaded image (max 1920px, WebP q82) and store it
 * in the Supabase Storage `portfolio-assets` bucket at <folder>/<slug>-<random>.webp.
 * Returns the public URL to save in `media_path`.
 */
export async function uploadImageToStorage(
  supabase: SupabaseClient,
  file: File,
  folder: string,
): Promise<string> {
  if (!FOLDERS.has(folder)) throw new Error('Invalid upload folder.');
  if (file.size <= 0) throw new Error('The uploaded file is empty.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Image must be smaller than 8 MB.');

  const mime = file.type.toLowerCase();
  const allowedExtensions = MIME_EXTENSIONS[mime];
  if (!allowedExtensions) throw new Error('Only JPG, PNG and WebP images are allowed.');

  const originalExt = (file.name.split('.').pop() ?? '').toLowerCase();
  if (!allowedExtensions.includes(originalExt)) {
    throw new Error('The file extension does not match the image type.');
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (!hasValidSignature(input, mime)) {
    throw new Error('The uploaded file is not a valid image.');
  }

  let optimized: Buffer;
  try {
    optimized = await sharp(input, { failOn: 'error' })
      .rotate()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new Error('Could not process the image.');
  }

  const baseName = slugify(file.name.replace(/\.[^.]+$/, '')) || 'image';
  const objectPath = `${folder}/${baseName}-${randomBytes(4).toString('hex')}.webp`;

  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, optimized, {
    contentType: 'image/webp',
    upsert: false,
    cacheControl: '31536000',
  });
  if (error) {
    throw new Error('Image upload failed: ' + error.message);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
  if (!data?.publicUrl) {
    throw new Error('Could not build the public image URL.');
  }

  return data.publicUrl;
}
