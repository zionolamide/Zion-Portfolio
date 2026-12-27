import { redirect } from 'next/navigation';
import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deleteSkillAction, saveSkillAction } from '@/lib/admin-actions';
import type { SkillRow } from '@/lib/types';
import { firstParam, parseId } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface SkillsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminSkillsPage({ searchParams }: SkillsPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase
    .from('skills')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const skills = (res.data ?? []) as SkillRow[];
  const categories = Array.from(new Set(skills.map((skill) => skill.category)));

  const editId = parseId(firstParam(sp.edit));
  const isNew = firstParam(sp.new) === '1';
  let editing: SkillRow | null = null;

  if (editId > 0) {
    const found = skills.find((skill) => skill.id === editId);
    if (!found) {
      redirect('/admin/skills?error=' + encodeURIComponent('That skill could not be found.'));
    }
    editing = found;
  } else if (isNew) {
    const nextOrder = skills.reduce((max, skill) => Math.max(max, skill.sort_order), 0) + 1;
    editing = {
      id: 0,
      category: categories[categories.length - 1] ?? '',
      name: '',
      sort_order: nextOrder,
      is_visible: true,
    };
  }

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{
          created: 'Skill added.',
          saved: 'Skill saved.',
          deleted: 'Skill deleted.',
        }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          <code>public.skills</code> stores one row per skill, grouped by <code>category</code> in
          the public Skills section. Lower order numbers appear first.
        </p>
        {!editing ? (
          <a className="btn btn--primary btn--sm" href="/admin/skills?new=1">
            + Add skill
          </a>
        ) : null}
      </div>

      <datalist id="skill-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      {editing ? (
        <form method="post" action={saveSkillAction} className="panel crud-card form-stack">
          <input type="hidden" name="id" value={editing.id} />
          <div className="crud-card__head">
            <h2>{editing.id > 0 ? 'Edit skill' : 'Add a new skill'}</h2>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Category</span>
              <input
                type="text"
                name="category"
                list="skill-categories"
                defaultValue={editing.category}
                required
                maxLength={120}
                placeholder="e.g. Web Development"
              />
            </label>
            <label className="field">
              <span>Skill name</span>
              <input
                type="text"
                name="name"
                defaultValue={editing.name}
                required
                maxLength={160}
                placeholder="e.g. Next.js"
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
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--sm">
              {editing.id > 0 ? 'Save skill' : 'Add skill'}
            </button>
            <a className="btn btn--ghost btn--sm" href="/admin/skills">
              Cancel
            </a>
          </div>
        </form>
      ) : null}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>All skills</h2>
            <p className="panel__sub">
              {skills.length} rows across {categories.length} categories · hidden skills stay saved
              but out of the public grid.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Category</th>
                <th>Skill</th>
                <th>Visibility</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {skills.map((skill) => (
                <tr key={skill.id}>
                  <td className="cell-nowrap">{skill.sort_order}</td>
                  <td>
                    <span className="badge badge--neutral">{skill.category}</span>
                  </td>
                  <td>
                    <strong>{skill.name}</strong>
                  </td>
                  <td>
                    <span
                      className={`badge ${skill.is_visible ? 'badge--success' : 'badge--muted'}`}
                    >
                      {skill.is_visible ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="cell-actions">
                    <a className="btn btn--ghost btn--sm" href={`/admin/skills?edit=${skill.id}`}>
                      Edit
                    </a>
                    <form method="post" action={deleteSkillAction} className="inline-form">
                      <input type="hidden" name="id" value={skill.id} />
                      <button
                        type="submit"
                        className="btn btn--danger btn--sm"
                        data-confirm="Delete this skill?"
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
