import { redirect } from 'next/navigation';
import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deleteEducationAction, saveEducationAction } from '@/lib/admin-actions';
import type { EducationRow } from '@/lib/types';
import { firstParam } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface EducationPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminEducationPage({ searchParams }: EducationPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase
    .from('education')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const education = (res.data ?? []) as EducationRow[];

  const editId = firstParam(sp.edit);
  const isNew = firstParam(sp.new) === '1';
  let editing: EducationRow | null = null;

  if (editId) {
    const found = education.find((entry) => entry.id === editId);
    if (!found) {
      redirect('/admin/education?error=' + encodeURIComponent('That education entry could not be found.'));
    }
    editing = found;
  } else if (isNew) {
    const nextOrder = education.reduce((max, entry) => Math.max(max, entry.sort_order ?? 0), 0) + 1;
    editing = {
      id: '',
      qualification: '',
      institution: '',
      period: '',
      description: '',
      is_visible: true,
      sort_order: nextOrder,
    };
  }

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{ saved: 'Education entry saved.', deleted: 'Education entry deleted.' }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          Stored in <code>public.education</code> (<code>qualification</code>,{' '}
          <code>institution</code>, <code>period</code>, <code>description</code>).
        </p>
        {!editing ? (
          <a className="btn btn--primary btn--sm" href="/admin/education?new=1">
            + Add education
          </a>
        ) : null}
      </div>

      {editing ? (
        <form method="post" action={saveEducationAction} className="panel crud-card form-stack">
          <input type="hidden" name="id" value={editing.id} />
          <div className="crud-card__head">
            <h2>{editing.id ? 'Edit education' : 'Add an education entry'}</h2>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Qualification</span>
              <input
                type="text"
                name="qualification"
                defaultValue={editing.qualification}
                required
                maxLength={180}
              />
            </label>
            <label className="field">
              <span>Institution</span>
              <input
                type="text"
                name="institution"
                defaultValue={editing.institution ?? ''}
                required
                maxLength={200}
              />
            </label>
            <label className="field">
              <span>Period / location</span>
              <input
                type="text"
                name="period"
                defaultValue={editing.period ?? ''}
                maxLength={80}
                placeholder="Optional"
              />
            </label>
            <label className="field field--small">
              <span>Order</span>
              <input type="number" name="sort_order" defaultValue={editing.sort_order ?? 0} />
            </label>
            <label className="check field--wide">
              <input
                type="checkbox"
                name="is_visible"
                value="1"
                defaultChecked={editing.is_visible !== false}
              />
              <span>Visible on the public site</span>
            </label>
            <label className="field field--wide">
              <span>Description</span>
              <textarea name="description" rows={4} defaultValue={editing.description ?? ''} />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--sm">
              {editing.id ? 'Save entry' : 'Add education'}
            </button>
            <a className="btn btn--ghost btn--sm" href="/admin/education">
              Cancel
            </a>
          </div>
        </form>
      ) : null}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>All education</h2>
            <p className="panel__sub">{education.length} entries.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Qualification</th>
                <th>Visibility</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {education.map((entry) => (
                <tr key={entry.id}>
                  <td className="cell-nowrap">{entry.sort_order}</td>
                  <td>
                    <strong>{entry.qualification}</strong>
                    <p className="cell-desc">
                      {entry.institution}
                      {entry.period ? ` · ${entry.period}` : ''}
                    </p>
                  </td>
                  <td>
                    <span
                      className={`badge ${entry.is_visible !== false ? 'badge--success' : 'badge--muted'}`}
                    >
                      {entry.is_visible !== false ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="cell-actions">
                    <a
                      className="btn btn--ghost btn--sm"
                      href={`/admin/education?edit=${entry.id}`}
                    >
                      Edit
                    </a>
                    <form method="post" action={deleteEducationAction} className="inline-form">
                      <input type="hidden" name="id" value={entry.id} />
                      <button
                        type="submit"
                        className="btn btn--danger btn--sm"
                        data-confirm="Delete this education entry?"
                      >
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
