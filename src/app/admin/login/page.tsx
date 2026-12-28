import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { getAdminContext } from '@/lib/admin';
import { hasSupabaseEnv } from '@/lib/supabase/env';
import { firstParam } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const sp = await searchParams;
  const reason = firstParam(sp.reason);

  if (!hasSupabaseEnv()) {
    return (
      <main className="login-body">
        <div className="login-shell">
          <div className="login-card">
            <a className="admin-brand admin-brand--center" href="/">
              <span className="admin-brand__mark">TZ</span>
              <span className="admin-brand__text">
                <strong>Zion</strong>
                <small>Portfolio CMS</small>
              </span>
            </a>
            <h1>Supabase setup required</h1>
            <p className="login-sub">
              The admin panel uses Supabase Auth. Add the following environment variables locally in{' '}
              <code>.env.local</code> and in your Vercel project settings:
            </p>
            <div className="alert alert--info">
              <code>NEXT_PUBLIC_SUPABASE_URL</code>
              <br />
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>
            </div>
            <p className="hint">
              Then run <code>supabase/schema.sql</code> and <code>supabase/seed.sql</code> in the
              Supabase SQL editor, create the admin user in Supabase Auth, and copy that user&apos;s
              UUID inside <code>public.is_admin()</code> (see README).
            </p>
            <p className="login-foot">
              <a href="/">← Back to portfolio</a>
            </p>
          </div>
        </div>
      </main>
    );
  }

  const { user, isAdmin } = await getAdminContext();
  if (user && isAdmin) {
    redirect('/admin');
  }

  const initialError =
    reason === 'not-admin'
      ? 'That signed-in account is not allowed by public.is_admin(). Add its Supabase Auth UUID inside public.is_admin() and try again.'
      : '';

  return (
    <main className="login-body">
      <div className="login-shell">
        <div className="login-card">
          <a className="admin-brand admin-brand--center" href="/">
            <span className="admin-brand__mark">TZ</span>
            <span className="admin-brand__text">
              <strong>Zion</strong>
              <small>Portfolio CMS</small>
            </span>
          </a>
          <h1>Admin sign in</h1>
          <p className="login-sub">
            Sign in with the Supabase Auth account whose UUID is allowed by <code>public.is_admin()</code>.
          </p>

          <LoginForm initialError={initialError} />

          <p className="login-foot">
            <a href="/">← Back to portfolio</a>
          </p>
        </div>
      </div>
    </main>
  );
}
