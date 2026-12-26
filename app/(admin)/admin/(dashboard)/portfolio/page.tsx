import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deletePortfolioItemAction, togglePortfolioItemAction } from '@/lib/admin-actions';
import { CATEGORY_KEYS, categoryLabel, PORTFOLIO_CATEGORIES } from '@/lib/constants';
import type { PortfolioCategory, PortfolioItem } from '@/lib/types';
import {
  firstParam,
  linkDomain,
  parseId,
  resolveMediaUrl,
  safeUrl,
  truncate,
} from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PER_PAGE = 24;

interface PortfolioListPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

interface PortfolioFilterState {
  category?: string;
  visibility?: string;
  flag?: string;
  q?: string;
  page?: number;
}

function buildPortfolioHref(params: PortfolioFilterState): string {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.visibility && params.visibility !== 'all') qs.set('visibility', params.visibility);
  if (params.flag) qs.set('flag', params.flag);
  if (params.q) qs.set('q', params.q);
  if (params.page && params.page > 1) qs.set('page', String(params.page));
  const query = qs.toString();
  return '/admin/portfolio' + (query ? '?' + query : '');
}

export default async function AdminPortfolioPage({ searchParams }: PortfolioListPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const categoryRaw = firstParam(sp.category);
  const filterCategory = CATEGORY_KEYS.includes(categoryRaw as PortfolioCategory) ? categoryRaw : '';
  const visibilityRaw = firstParam(sp.visibility);
  const filterVisibility = ['visible', 'hidden'].includes(visibilityRaw) ? visibilityRaw : 'all';
  const filterFlag = firstParam(sp.flag) === 'needs_url' ? 'needs_url' : '';
  const filterSearch = firstParam(sp.q).trim().slice(0, 100);

  const matchFilters: Record<string, string | boolean> = {};
  if (filterCategory) matchFilters.category = filterCategory;
  if (filterVisibility === 'visible') matchFilters.is_visible = true;
  if (filterVisibility === 'hidden') matchFilters.is_visible = false;
  if (filterFlag === 'needs_url') matchFilters.needs_url = true;

  const res = await supabase
    .from('portfolio_items')
    .select('*')
    .match(matchFilters)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: false });

  const allItems = (res.data ?? []) as PortfolioItem[];
  const needle = filterSearch.toLowerCase();
  const filtered = needle
    ? allItems.filter((item) =>
        [item.title, item.description ?? '', item.tags ?? '', item.url ?? ''].some((value) =>
          value.toLowerCase().includes(needle),
        ),
      )
    : allItems;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, parseId(firstParam(sp.page)) || 1), totalPages);
  const offset = (page - 1) * PER_PAGE;
  const items = filtered.slice(offset, offset + PER_PAGE);

  const activeFilters = {
    category: filterCategory,
    visibility: filterVisibility,
    flag: filterFlag,
    q: filterSearch,
  };
  const returnTo = buildPortfolioHref({ ...activeFilters, page });
  const resetHref = '/admin/portfolio';
  const hasFilters = Boolean(filterCategory || filterVisibility !== 'all' || filterFlag || filterSearch);

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{
          created: 'Portfolio item added.',
          updated: 'Portfolio item updated.',
          deleted: 'Portfolio item deleted.',
          shown: 'Portfolio item is now visible on the public site.',
          hidden: 'Portfolio item is now hidden from the public site.',
        }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          <strong>{total}</strong> item(s) match the current view. Hidden items never reach the
          public site (they are filtered by RLS and by the public query).
        </p>
        <div className="page-actions__buttons">
          <a
            className="btn btn--primary btn--sm"
            href={
              filterCategory
                ? `/admin/portfolio/new?category=${encodeURIComponent(filterCategory)}`
                : '/admin/portfolio/new'
            }
          >
            + Add portfolio item
          </a>
        </div>
      </div>

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>Portfolio items</h2>
            <p className="panel__sub">
              Search, filter and publish. Toggle visibility to show or hide an item instantly.
            </p>
          </div>
        </div>

        <form method="get" action="/admin/portfolio" className="filter-bar">
          <label className="filter-field">
            <span className="sr-only">Category</span>
            <select name="category" defaultValue={filterCategory}>
              <option value="">All categories</option>
              {CATEGORY_KEYS.map((key) => (
                <option key={key} value={key}>
                  {PORTFOLIO_CATEGORIES[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-field">
            <span className="sr-only">Visibility</span>
            <select name="visibility" defaultValue={filterVisibility}>
              <option value="all">All visibility</option>
              <option value="visible">Visible only</option>
              <option value="hidden">Hidden drafts</option>
            </select>
          </label>
          <label className="filter-field">
            <span className="sr-only">Flag</span>
            <select name="flag" defaultValue={filterFlag}>
              <option value="">Any link status</option>
              <option value="needs_url">Needs direct URL</option>
            </select>
          </label>
          <label className="filter-field filter-field--grow">
            <span className="sr-only">Search</span>
            <input
              type="search"
              name="q"
              defaultValue={filterSearch}
              placeholder="Search title, tags or URL…"
            />
          </label>
          <button type="submit" className="btn btn--ghost btn--sm">
            Apply
          </button>
          {hasFilters ? (
            <a className="btn btn--ghost btn--sm" href={resetHref}>
              Reset
            </a>
          ) : null}
        </form>

        <div className="table-wrap">
          <table className="data-table data-table--portfolio">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Link</th>
                <th>Visibility</th>
                <th>Order</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <p className="empty-note">
                      No portfolio items match these filters.{' '}
                      {hasFilters ? <a href={resetHref}>Clear filters</a> : null}
                    </p>
                  </td>
                </tr>
              ) : null}

              {items.map((item) => {
                const thumb = resolveMediaUrl(item.media_path);
                const itemUrl = safeUrl(item.url);
                return (
                  <tr key={item.id} className={item.is_visible ? '' : 'row--draft'}>
                    <td>
                      <div className="item-cell">
                        <div className="item-thumb">
                          {thumb ? (
                            <img src={thumb} alt="" loading="lazy" />
                          ) : (
                            <span>{item.title.slice(0, 1).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="item-cell__body">
                          <strong>{item.title}</strong>
                          <p className="cell-desc">{truncate(item.description, 100)}</p>
                          <div className="badge-row">
                            {item.is_featured ? (
                              <span className="badge badge--accent">Featured</span>
                            ) : null}
                            {item.needs_url ? (
                              <span className="badge badge--warning">Needs direct URL</span>
                            ) : null}
                            {!item.is_visible ? (
                              <span className="badge badge--muted">Hidden</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge--neutral">{categoryLabel(item.category)}</span>
                    </td>
                    <td className="cell-link">
                      {itemUrl ? (
                        <a href={itemUrl} target="_blank" rel="noopener noreferrer">
                          {linkDomain(itemUrl) || itemUrl} ↗
                        </a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${item.is_visible ? 'badge--success' : 'badge--muted'}`}
                      >
                        {item.is_visible ? 'Visible' : 'Hidden'}
                      </span>
                      <form
                        method="post"
                        action={togglePortfolioItemAction}
                        className="inline-form inline-form--stack"
                      >
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="return_to" value={returnTo} />
                        <button type="submit" className="btn btn--ghost btn--xs">
                          {item.is_visible ? 'Hide' : 'Show'}
                        </button>
                      </form>
                    </td>
                    <td className="cell-nowrap">{item.sort_order}</td>
                    <td className="cell-actions">
                      <a className="btn btn--ghost btn--sm" href={`/admin/portfolio/${item.id}`}>
                        Edit
                      </a>
                      <form
                        method="post"
                        action={deletePortfolioItemAction}
                        className="inline-form"
                      >
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="return_to" value={returnTo} />
                        <button
                          type="submit"
                          className="btn btn--danger btn--sm"
                          data-confirm="Delete this portfolio item? This cannot be undone."
                        >
                          Delete
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 ? (
          <nav className="pagination" aria-label="Portfolio pagination">
            <span className="pagination__info">
              Showing {offset + 1}–{Math.min(offset + PER_PAGE, total)} of {total}
            </span>
            <div className="pagination__links">
              {page > 1 ? (
                <a
                  className="btn btn--ghost btn--sm"
                  href={buildPortfolioHref({ ...activeFilters, page: page - 1 })}
                >
                  ← Prev
                </a>
              ) : null}
              <span className="pagination__current">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <a
                  className="btn btn--ghost btn--sm"
                  href={buildPortfolioHref({ ...activeFilters, page: page + 1 })}
                >
                  Next →
                </a>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
