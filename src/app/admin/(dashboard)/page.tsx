import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { categoryLabel } from '@/lib/constants';
import type { Inquiry } from '@/lib/types';
import { firstParam, formatDateTime, linkDomain, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface OverviewPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

type FlaggedItem = {
  id: string;
  title: string;
  category: string;
  live_url: string | null;
  url: string | null;
  is_visible: boolean;
};

export default async function AdminOverviewPage({ searchParams }: OverviewPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const error = firstParam(sp.error) || undefined;

  const [
    visibleRes,
    hiddenRes,
    flaggedCountRes,
    unreadRes,
    totalRes,
    flaggedRes,
    recentRes,
  ] = await Promise.all([
    supabase.from('portfolio_items').select('id', { count: 'exact', head: true }).eq('is_visible', true),
    supabase.from('portfolio_items').select('id', { count: 'exact', head: true }).eq('is_visible', false),
    supabase.from('portfolio_items').select('id', { count: 'exact', head: true }).eq('needs_url', true),
    supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('is_read', false),
    supabase.from('inquiries').select('id', { count: 'exact', head: true }),
    supabase
      .from('portfolio_items')
      .select('id, title, category, live_url, url, is_visible')
      .eq('needs_url', true)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('inquiries')
      .select('id, name, email, message, is_read, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(5),
  ]);

  const stats = {
    visible: visibleRes.count ?? 0,
    hidden: hiddenRes.count ?? 0,
    flagged: flaggedCountRes.count ?? 0,
    unread: unreadRes.count ?? 0,
    inquiries: totalRes.count ?? 0,
  };
  const flaggedItems = (flaggedRes.data ?? []) as FlaggedItem[];
  const recentInquiries = (recentRes.data ?? []) as Inquiry[];
  const queryError = [visibleRes, hiddenRes, flaggedCountRes, unreadRes, totalRes, flaggedRes, recentRes]
    .map((result) => result.error?.message)
    .find(Boolean);

  return (
    <>
      <Notice error={error || queryError} />

      <section className="stat-grid" aria-label="At a glance">
        <a className="stat-card" href="/admin/portfolio?visibility=visible">
          <span className="stat-card__label">Visible portfolio items</span>
          <strong className="stat-card__value">{stats.visible}</strong>
          <span className="stat-card__hint">Live on the public site</span>
        </a>
        <a className="stat-card" href="/admin/portfolio?visibility=hidden">
          <span className="stat-card__label">Hidden drafts</span>
          <strong className="stat-card__value">{stats.hidden}</strong>
          <span className="stat-card__hint">Review, then toggle visibility</span>
        </a>
        <a
          className={`stat-card${stats.flagged > 0 ? ' stat-card--warning' : ''}`}
          href="/admin/portfolio?flag=needs_url"
        >
          <span className="stat-card__label">Needs direct URL</span>
          <strong className="stat-card__value">{stats.flagged}</strong>
          <span className="stat-card__hint">Flagged links to replace</span>
        </a>
        <a
          className={`stat-card${stats.unread > 0 ? ' stat-card--accent' : ''}`}
          href="/admin/inquiries"
        >
          <span className="stat-card__label">Unread inquiries</span>
          <strong className="stat-card__value">{stats.unread}</strong>
          <span className="stat-card__hint">{stats.inquiries} total received</span>
        </a>
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel__head">
            <div>
              <h2>Needs attention</h2>
              <p className="panel__sub">
                Links flagged “Needs direct URL” stay visible here until you replace or clear them.
              </p>
            </div>
            <span className={`badge ${stats.flagged > 0 ? 'badge--warning' : 'badge--neutral'}`}>
              {stats.flagged} flagged
            </span>
          </div>

          {flaggedItems.length === 0 ? (
            <p className="empty-note">
              Nothing is flagged right now. Every portfolio link points to a direct destination.
            </p>
          ) : (
            <>
              <ul className="flag-list">
                {flaggedItems.map((item) => (
                  <li className="flag-item" key={item.id}>
                    <div className="flag-item__body">
                      <strong>{item.title}</strong>
                      <span className="flag-item__meta">
                        <span className="badge badge--neutral">{categoryLabel(item.category)}</span>
                        <code>{linkDomain(item.live_url || item.url || '') || 'No URL'}</code>
                        {!item.is_visible ? <span className="badge badge--muted">Hidden</span> : null}
                      </span>
                    </div>
                    <a className="btn btn--ghost btn--sm" href={`/admin/portfolio/${item.id}`}>
                      Edit item
                    </a>
                  </li>
                ))}
              </ul>
              <p className="hint">
                The <code>shorturl.at</code> entries are legacy backup links - replace them with the
                channel&apos;s direct URL (or delete the draft) and untick “Needs direct URL”.
              </p>
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel__head">
            <div>
              <h2>Quick actions</h2>
              <p className="panel__sub">Everything you publish is controlled from here.</p>
            </div>
          </div>
          <div className="quick-actions">
            <a className="quick-link" href="/admin/portfolio/new">
              <span className="quick-link__title">+ Add portfolio item</span>
              <span className="quick-link__desc">Website, graphic, video, writing or VA work</span>
            </a>
            <a className="quick-link" href="/admin/content">
              <span className="quick-link__title">Edit hero, about &amp; contact</span>
              <span className="quick-link__desc">Profile copy, links, images and details</span>
            </a>
            <a className="quick-link" href="/admin/inquiries">
              <span className="quick-link__title">Read contact inquiries</span>
              <span className="quick-link__desc">
                {stats.unread} unread · {stats.inquiries} total
              </span>
            </a>
            <a className="quick-link" href="/" target="_blank" rel="noopener noreferrer">
              <span className="quick-link__title">Open public portfolio</span>
              <span className="quick-link__desc">View the live site in a new tab</span>
            </a>
          </div>
          <p className="hint">
            Media uploaded in the admin panel is stored in Supabase Storage (bucket{' '}
            <code>portfolio-assets</code>); seeded media is served from <code>public/assets/</code>.
          </p>
        </section>
      </div>

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>Recent inquiries</h2>
            <p className="panel__sub">Newest messages from the contact form.</p>
          </div>
          <a className="panel__link" href="/admin/inquiries">
            View all →
          </a>
        </div>

        {recentInquiries.length === 0 ? (
          <p className="empty-note">
            No inquiries yet. When someone sends the contact form, it will appear here and in
            Inquiries.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>Message</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentInquiries.map((inquiry) => (
                  <tr key={inquiry.id}>
                    <td>
                      <strong>{inquiry.name}</strong>
                      <br />
                      <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                    </td>
                    <td className="cell-message">{truncate(inquiry.message, 120)}</td>
                    <td className="cell-nowrap">{formatDateTime(inquiry.created_at)}</td>
                    <td>
                      <span
                        className={`badge ${inquiry.is_read ? 'badge--neutral' : 'badge--accent'}`}
                      >
                        {inquiry.is_read ? 'Read' : 'New'}
                      </span>
                    </td>
                    <td>
                      <a
                        className="btn btn--ghost btn--sm"
                        href={`/admin/inquiries?focus=${inquiry.id}`}
                      >
                        Open
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
