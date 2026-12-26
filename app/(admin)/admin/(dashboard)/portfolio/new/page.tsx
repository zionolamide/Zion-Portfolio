import { PortfolioForm } from '@/components/admin/PortfolioForm';
import { requireAdmin } from '@/lib/admin';
import { CATEGORY_KEYS } from '@/lib/constants';
import type { PortfolioCategory, PortfolioItem } from '@/lib/types';
import { firstParam } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface NewPortfolioItemPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function NewPortfolioItemPage({ searchParams }: NewPortfolioItemPageProps) {
  await requireAdmin();
  const sp = await searchParams;
  const requested = firstParam(sp.category);
  const category = CATEGORY_KEYS.includes(requested as PortfolioCategory)
    ? (requested as PortfolioCategory)
    : 'web';
  const error = firstParam(sp.error) || undefined;

  const item: PortfolioItem = {
    id: 0,
    title: '',
    category,
    description: '',
    url: '',
    media_path: null,
    tags: '',
    is_featured: false,
    is_visible: true,
    needs_url: false,
    sort_order: 0,
  };

  return (
    <>
      <div className="page-actions">
        <p className="hint panel-intro">
          Add a website, design sample, video/social page, writing piece or VA case study. New
          items are visible immediately unless you untick “Visible”.
        </p>
        <a className="btn btn--ghost btn--sm" href="/admin/portfolio">
          ← Back to portfolio
        </a>
      </div>
      <PortfolioForm item={item} error={error} />
    </>
  );
}
