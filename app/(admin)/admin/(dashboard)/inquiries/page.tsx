import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import {
  deleteInquiryAction,
  markAllInquiriesReadAction,
  setInquiryReadAction,
} from '@/lib/admin-actions';
import type { Inquiry } from '@/lib/types';
import { firstParam, formatDateTime, parseId, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PER_PAGE = 20;

interface InquiriesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function MultilineText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <>
      {lines.map((line, index) => (
        <span key={index}>
          {line}
          {index < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </>
  );
}

export default async function AdminInquiriesPage({ searchParams }: InquiriesPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;
  const focusId = parseId(firstParam(sp.focus));

  const [totalRes, unreadRes] = await Promise.all([
    supabase.from('inquiries').select('id', { count: 'exact', head: true }),
    supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('is_read', false),
  ]);
  const total = totalRes.count ?? 0;
  const unread = unreadRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, parseId(firstParam(sp.page)) || 1), totalPages);
  const offset = (page - 1) * PER_PAGE;

  const listRes = await supabase
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + PER_PAGE - 1);
  const inquiries = (listRes.data ?? []) as Inquiry[];

  const returnTo = page > 1 ? `/admin/inquiries?page=${page}` : '/admin/inquiries';

  return (
    <>
      <Notice
        notice={notice}
        error={error || listRes.error?.message || totalRes.error?.message || unreadRes.error?.message}
        messages={{
          read: 'Inquiry marked as read.',
          unread: 'Inquiry marked as unread.',
          deleted: 'Inquiry deleted.',
          'all-read': 'All inquiries marked as read.',
        }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          <strong>{unread}</strong> unread of <strong>{total}</strong> total inquiries. Messages are
          stored in <code>public.inquiries</code> (validated inserts from the public contact form).
        </p>
        {unread > 0 ? (
          <form method="post" action={markAllInquiriesReadAction} className="inline-form">
            <input type="hidden" name="return_to" value={returnTo} />
            <button type="submit" className="btn btn--ghost btn--sm">
              Mark all as read
            </button>
          </form>
        ) : null}
      </div>

      {inquiries.length === 0 ? (
        <section className="panel">
          <p className="empty-note">
            No inquiries yet. Messages sent through the public contact form will appear here.
          </p>
        </section>
      ) : (
        <div className="inquiry-list">
          {inquiries.map((inquiry) => {
            const focused = focusId > 0 && inquiry.id === focusId;
            const replyHref = `mailto:${inquiry.email}?subject=${encodeURIComponent(
              'Re: Your inquiry to Timehin Zion',
            )}`;
            return (
              <article
                key={inquiry.id}
                id={`inquiry-${inquiry.id}`}
                className={`inquiry-card${inquiry.is_read ? '' : ' is-unread'}${
                  focused ? ' is-focused' : ''
                }`}
              >
                <header className="inquiry-card__head">
                  <div className="inquiry-card__who">
                    <strong>{inquiry.name}</strong>
                    <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                  </div>
                  <div className="inquiry-card__meta">
                    <span
                      className={`badge ${inquiry.is_read ? 'badge--neutral' : 'badge--accent'}`}
                    >
                      {inquiry.is_read ? 'Read' : 'New'}
                    </span>
                    <time dateTime={inquiry.created_at}>{formatDateTime(inquiry.created_at)}</time>
                  </div>
                </header>

                <div className="inquiry-card__message">
                  <MultilineText text={inquiry.message} />
                </div>

                <footer className="inquiry-card__foot">
                  <span className="inquiry-card__meta-line">
                    IP {inquiry.ip_address || 'unknown'}
                    {inquiry.user_agent ? ` · ${truncate(inquiry.user_agent, 70)}` : ''}
                  </span>
                  <div className="inline-actions">
                    <a className="btn btn--primary btn--sm" href={replyHref}>
                      Reply by email
                    </a>

                    <form
                      method="post"
                      action={setInquiryReadAction}
                      className="inline-form"
                    >
                      <input type="hidden" name="id" value={inquiry.id} />
                      <input type="hidden" name="return_to" value={returnTo} />
                      <input type="hidden" name="read" value={inquiry.is_read ? '0' : '1'} />
                      <button type="submit" className="btn btn--ghost btn--sm">
                        {inquiry.is_read ? 'Mark unread' : 'Mark read'}
                      </button>
                    </form>

                    <form method="post" action={deleteInquiryAction} className="inline-form">
                      <input type="hidden" name="id" value={inquiry.id} />
                      <input type="hidden" name="return_to" value={returnTo} />
                      <button
                        type="submit"
                        className="btn btn--danger btn--sm"
                        data-confirm="Delete this inquiry? This cannot be undone."
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="pagination" aria-label="Inquiries pagination">
          <span className="pagination__info">
            Page {page} of {totalPages}
          </span>
          <div className="pagination__links">
            {page > 1 ? (
              <a className="btn btn--ghost btn--sm" href={`/admin/inquiries?page=${page - 1}`}>
                ← Newer
              </a>
            ) : null}
            {page < totalPages ? (
              <a className="btn btn--ghost btn--sm" href={`/admin/inquiries?page=${page + 1}`}>
                Older →
              </a>
            ) : null}
          </div>
        </nav>
      ) : null}
    </>
  );
}
