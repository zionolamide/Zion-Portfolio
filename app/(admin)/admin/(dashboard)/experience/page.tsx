import { redirect } from 'next/navigation';
import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deleteExperienceAction, saveExperienceAction } from '@/lib/admin-actions';
import type { Experience } from '@/lib/types';
import { firstParam, parseId, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface ExperiencePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminExperiencePage({ searchParams }: ExperiencePageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase
    .from('experience')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const experiences = (res.data ?? []) as Experience[];

  const editId = parseId(firstParam(sp.edit));
  const isNew = firstParam(sp.new) === '1';
  let editing: Experience | null = null;

  if (editId > 0) {
    const found = experiences.find((experience) => experience.id === editId);
    if (!found) {
      redirect('/admin/experience?error=' + encodeURIComponent('That experience entry could not be found.'));
    }
    editing = found;
  } else if (isNew) {
    const nextOrder = experiences.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;
    editing = {
      id: 0,
      role_title: '',
      company: '',
      period_label: '',
      description: '',
      sort_order: nextOrder,
      is_visible: true,
    };
  }

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{ saved: 'Experience entry saved.', deleted: 'Experience entry deleted.' }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          Entries appear newest first on the public site — lower order numbers appear first.
        </p>
        {!editing ? (
          <a className="btn btn--primary btn--sm" href="/admin/experience?new=1">
            + Add experience
          </a>
        ) : null}
      </div>

      {editing ? (
        <form method="post" action={saveExperienceAction} className="panel crud-card form-stack">
          <input type="hidden" name="id" value={editing.id} />
          <div className="crud-card__head">
            <h2>{editing.id > 0 ? 'Edit experience' : 'Add a new experience'}</h2>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Role / title</span>
              <input
                type="text"
                name="role_title"
                defaultValue={editing.role_title}
                required
                maxLength={180}
              />
            </label>
            <label className="field">
              <span>Company / organisation</span>
              <input
                type="text"
                name="company"
                defaultValue={editing.company}
                required
                maxLength={180}
              />
            </label>
            <label className="field">
              <span>Period</span>
              <input
                type="text"
                name="period_label"
                defaultValue={editing.period_label}
                maxLength={80}
                placeholder="e.g. Jun 2023 – Present"
              />
            </label>
            <label className="field field--small">
              <span>Order</span>
              <input type="number" name="sort_order" defaultValue={editing.sort_order} />
            </label>
            <label className="check field--wide">
              <input
                type="checkbox"
                name="is_visible"
                value="1"
                defaultChecked={editing.is_visible}
              />
              <span>Visible on the public site</span>
            </label>
            <label className="field field--wide">
              <span>Description</span>
              <textarea
                name="description"
                rows={4}
                required
                defaultValue={editing.description}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--sm">
              {editing.id > 0 ? 'Save entry' : 'Add experience'}
            </button>
            <a className="btn btn--ghost btn--sm" href="/admin/experience">
              Cancel
            </a>
          </div>
        </form>
      ) : null}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>All experience</h2>
            <p className="panel__sub">{experiences.length} entries · shown in the Experience timeline.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Role &amp; company</th>
                <th>Period</th>
                <th>Visibility</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {experiences.map((experience) => (
                <tr key={experience.id}>
                  <td className="cell-nowrap">{experience.sort_order}</td>
                  <td>
                    <strong>{experience.role_title}</strong>
                    <p className="cell-desc">
                      {experience.company} — {truncate(experience.description, 110)}
                    </p>
                  </td>
                  <td className="cell-nowrap">{experience.period_label}</td>
                  <td>
                    <span
                      className={`badge ${experience.is_visible ? 'badge--success' : 'badge--muted'}`}
                    >
                      {experience.is_visible ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="cell-actions">
                    <a
                      className="btn btn--ghost btn--sm"
                      href={`/admin/experience?edit=${experience.id}`}
                    >
                      Edit
                    </a>
                    <form method="post" action={deleteExperienceAction} className="inline-form">
                      <input type="hidden" name="id" value={experience.id} />
                      <button
                        type="submit"
                        className="btn btn--danger btn--sm"
                        data-confirm="Delete this experience entry?"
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
