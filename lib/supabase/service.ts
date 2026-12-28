import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from './env';

/**
 * Server-only Supabase client using the service role key.
 * Used by admin pages/actions ONLY after the caller's session has been
 * verified via getUser() and public.is_admin(). Never import this file from
 * client components.
 */
export function createServiceSupabase(): SupabaseClient | null {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!SUPABASE_URL || !serviceKey) return null;
  return createClient(SUPABASE_URL, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function hasServiceKey(): boolean {
  return Boolean(SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''));
}
