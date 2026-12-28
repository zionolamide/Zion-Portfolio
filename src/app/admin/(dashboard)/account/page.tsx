import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { updatePasswordAction } from '@/lib/admin-actions';
import { firstParam } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface AccountPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminAccountPage({ searchParams }: AccountPageProps) {
  const { user } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  return (
    <>
      <Notice
        notice={notice}
        error={error}
        messages={{ 'password-updated': 'Password updated. Use the new password next time you sign in.' }}
      />

      <div className="account-grid">
        <section className="panel">
          <div className="panel__head">
            <div>
              <h2>Account details</h2>
              <p className="panel__sub">
                There is one admin account, managed through Supabase Auth. Change the password here;
                change the email from the Supabase Auth dashboard.
              </p>
            </div>
          </div>

          <form method="post" action={updatePasswordAction} className="form-stack">
            <div className="field-grid">
              <label className="field field--wide">
                <span>Admin email</span>
                <input type="email" value={user.email ?? ''} readOnly disabled />
                <small>Email changes are handled in Supabase Dashboard → Authentication → Users.</small>
              </label>
              <label className="field">
                <span>New password</span>
                <input
                  type="password"
                  name="new_password"
                  minLength={10}
                  required
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                />
              </label>
              <label className="field">
                <span>Confirm new password</span>
                <input
                  type="password"
                  name="confirm_password"
                  minLength={10}
                  required
                  autoComplete="new-password"
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn--primary btn--sm">
                Update password
              </button>
            </div>
          </form>
        </section>

        <section className="panel panel--info">
          <div className="panel__head">
            <div>
              <h2>Security notes</h2>
              <p className="panel__sub">What protects this admin panel.</p>
            </div>
          </div>
          <ul className="check-list">
            <li>Sign-in is handled by Supabase Auth; passwords never touch application tables.</li>
            <li>
              <code>public.is_admin()</code> allows access when <code>auth.uid()</code> matches the admin UUID configured inside the function.
            </li>
            <li>
              Row Level Security is enabled on every table: public reads see only{' '}
              <code>is_visible = true</code> rows; hidden drafts/flyers are admin-only.
            </li>
            <li>
              Contact messages insert directly into <code>public.inquiries</code> through{' '}
              <code>/api/contact</code>; RLS allows validated public inserts and admin-only reads.
            </li>
            <li>
              Uploads are validated server-side (type, extension, magic bytes) and resized/compressed
              with Sharp before reaching the <code>portfolio-assets</code> Storage bucket; writes are
              admin-only via <code>public.is_admin()</code>.
            </li>
            <li>
              <code>SUPABASE_SERVICE_ROLE_KEY</code> is used only in server-side admin pages and actions after <code>public.is_admin()</code> is verified. Never prefix it with <code>NEXT_PUBLIC_</code> or use it in client components.
            </li>
            <li>The middleware refreshes Supabase Auth cookies on every /admin request.</li>
          </ul>
          <p className="hint">
            Signed in as <strong>{user.email ?? 'admin'}</strong> · Auth UUID: <code>{user.id}</code>
          </p>
        </section>
      </div>
    </>
  );
}
