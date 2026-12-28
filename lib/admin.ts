import { redirect } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hasSupabaseEnv } from './supabase/env';
import { createServerSupabase } from './supabase/server';
import { createServiceSupabase } from './supabase/service';

export interface AdminUser {
  id: string;
  email?: string | null;
}

export interface AdminContext {
  /** Data client: service role when configured (server-only), otherwise the admin's session client. */
  supabase: SupabaseClient;
  /** Session-bound client used for auth operations (sign out, password update). */
  authSupabase: SupabaseClient;
  user: AdminUser | null;
  isAdmin: boolean;
}

export async function getAdminContext(): Promise<AdminContext> {
  if (!hasSupabaseEnv()) {
    const empty = null as unknown as SupabaseClient;
    return { supabase: empty, authSupabase: empty, user: null, isAdmin: false };
  }

  try {
    const authSupabase = await createServerSupabase();
    const {
      data: { user },
    } = await authSupabase.auth.getUser();

    if (!user) {
      return { supabase: authSupabase, authSupabase, user: null, isAdmin: false };
    }

    const { data, error } = await authSupabase.rpc('is_admin');
    const isAdmin = !error && data === true;
    const adminUser = { id: user.id, email: user.email };

    if (!isAdmin) {
      return { supabase: authSupabase, authSupabase, user: adminUser, isAdmin: false };
    }

    const dataClient = createServiceSupabase() ?? authSupabase;
    return { supabase: dataClient, authSupabase, user: adminUser, isAdmin: true };
  } catch (error) {
    console.error('Admin auth context failed:', error);
    const empty = null as unknown as SupabaseClient;
    return { supabase: empty, authSupabase: empty, user: null, isAdmin: false };
  }
}

export async function requireAdmin(): Promise<{
  supabase: SupabaseClient;
  authSupabase: SupabaseClient;
  user: AdminUser;
}> {
  if (!hasSupabaseEnv()) redirect('/admin/login');
  const context = await getAdminContext();
  if (!context.user) redirect('/admin/login');
  if (!context.isAdmin) redirect('/admin/login?reason=not-admin');
  return { supabase: context.supabase, authSupabase: context.authSupabase, user: context.user };
}
