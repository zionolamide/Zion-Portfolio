import { redirect } from 'next/navigation';
import { hasSupabaseEnv } from './supabase/env';
import { createServerSupabase } from './supabase/server';

export interface AdminContext {
  supabase: Awaited<ReturnType<typeof createServerSupabase>>;
  user: { id: string; email?: string | null } | null;
  isAdmin: boolean;
}

export async function getAdminContext(): Promise<AdminContext> {
  if (!hasSupabaseEnv()) {
    return {
      supabase: null as unknown as AdminContext['supabase'],
      user: null,
      isAdmin: false,
    };
  }

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { supabase, user: null, isAdmin: false };
    }

    const { data, error } = await supabase.rpc('is_admin');
    return { supabase, user: { id: user.id, email: user.email }, isAdmin: !error && data === true };
  } catch (error) {
    console.error('Admin auth context failed:', error);
    return {
      supabase: null as unknown as AdminContext['supabase'],
      user: null,
      isAdmin: false,
    };
  }
}

export async function requireAdmin(): Promise<{
  supabase: AdminContext['supabase'];
  user: { id: string; email?: string | null };
}> {
  if (!hasSupabaseEnv()) redirect('/admin/login');
  const context = await getAdminContext();
  if (!context.user) redirect('/admin/login');
  if (!context.isAdmin) redirect('/admin/login?reason=not-admin');
  return { supabase: context.supabase, user: context.user };
}
