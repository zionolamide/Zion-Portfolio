import { redirect } from 'next/navigation';
import { PortfolioForm } from '@/components/admin/PortfolioForm';
import { requireAdmin } from '@/lib/admin';
import { normalizePortfolioItem } from '@/lib/data';
import type { PortfolioRow } from '@/lib/types';
import { firstParam } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface EditPortfolioItemPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function EditPortfolioItemPage({
  params,
  searchParams,
}: EditPortfolioItemPageProps) {
  const { supabase } = await requireAdmin();
  const [{ id: idParam }, sp] = await Promise.all([params, searchParams]);
  const id = idParam.trim();
  if (!id) {
    redirect('/admin/portfolio?error=' + encodeURIComponent('That portfolio item could not be found.'));
  }

  const res = await supabase.from('portfolio_items').select('*').eq('id', id).maybeSingle();
  if (res.error || !res.data) {
    redirect(
      '/admin/portfolio?error=' +
        encodeURIComponent(res.error?.message || 'That portfolio item could not be found.'),
    );
  }

  const item = normalizePortfolioItem(res.data as PortfolioRow);
  const error = firstParam(sp.error) || undefined;

  return (
    <>
      <div className="page-actions">
        <p className="hint panel-intro">
          Editing item #{item.id}. Hidden items stay off the public site until Visible is ticked or
          the Show toggle is used.
        </p>
        <a className="btn btn--ghost btn--sm" href="/admin/portfolio">
          ← Back to portfolio
        </a>
      </div>
      <PortfolioForm item={item} error={error} />
    </>
  );
}
