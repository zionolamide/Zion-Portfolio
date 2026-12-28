import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/admin/AdminNav';
import { logoutAction } from '@/lib/admin-actions';
import { getAdminContext } from '@/lib/admin';
import { hasSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  if (!hasSupabaseEnv()) {
    redirect('/admin/login');
  }

  const { supabase, user, isAdmin } = await getAdminContext();
  if (!user) {
    redirect('/admin/login');
  }

  if (!isAdmin) {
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
            <h1>Not authorized</h1>
            <p className="login-sub">
              Signed in as {user.email ?? 'unknown'}, but this account is not listed in{' '}
              <code>public.is_admin()</code>. Set the UUID below inside <code>public.is_admin()</code> in the
              Supabase SQL editor, then reload this page.
            </p>
            <div className="alert alert--info">
              Auth UUID: <code>{user.id}</code>
            </div>
            <form action={logoutAction}>
              <button type="submit" className="btn btn--primary btn--block">
                Sign out
              </button>
            </form>
            <p className="login-foot">
              <a href="/">← Back to portfolio</a>
            </p>
          </div>
        </div>
      </main>
    );
  }

  const unreadRes = await supabase
    .from('inquiries')
    .select('id', { count: 'exact', head: true })
    .eq('is_read', false);
  const unread = unreadRes.count ?? 0;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
        <a className="admin-brand" href="/admin">
          <span className="admin-brand__mark">TZ</span>
          <span className="admin-brand__text">
            <strong>Zion</strong>
            <small>Portfolio CMS</small>
          </span>
        </a>

        <AdminNav unread={unread} />

        <div className="admin-sidebar__footer">
          <a className="admin-view-site" href="/" target="_blank" rel="noopener noreferrer">
            View live site <span aria-hidden="true">↗</span>
          </a>
          <form action={logoutAction}>
            <button type="submit" className="admin-logout">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <button
        type="button"
        className="admin-sidebar-overlay"
        data-sidebar-close=""
        aria-label="Close navigation"
      />

      <div className="admin-content">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            data-sidebar-toggle=""
            aria-controls="admin-sidebar"
            aria-expanded={false}
            aria-label="Open navigation"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="admin-topbar__title">
            <h1>Portfolio CMS</h1>
            <p>Signed in as {user.email ?? 'admin'}</p>
          </div>
          <div className="admin-topbar__actions">
            <a className="btn btn--ghost btn--sm" href="/" target="_blank" rel="noopener noreferrer">
              View site ↗
            </a>
          </div>
        </header>

        <main className="admin-main" id="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
}
