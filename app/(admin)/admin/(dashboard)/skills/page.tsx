import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deleteSkillGroupAction, saveSkillGroupAction } from '@/lib/admin-actions';
import type { SkillGroup } from '@/lib/types';
import { firstParam, splitLines } from '@/lib/utils';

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
    .from('skill_groups')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const groups = (res.data ?? []) as SkillGroup[];
  const nextOrder = groups.reduce((max, group) => Math.max(max, group.sort_order), 0) + 1;

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{ saved: 'Skill group saved.', deleted: 'Skill group deleted.' }}
      />

      <details className="panel panel--collapsible">
        <summary className="panel__summary">
          <span>+ Add a new skill group</span>
        </summary>
        <form
          method="post"
          action={saveSkillGroupAction}
          className="crud-card__form form-stack"
        >
          <input type="hidden" name="id" value={0} />
          <div className="field-grid">
            <label className="field">
              <span>Group title</span>
              <input
                type="text"
                name="title"
                required
                maxLength={120}
                placeholder="e.g. Web Development"
              />
            </label>
            <label className="field field--small">
              <span>Order</span>
              <input type="number" name="sort_order" defaultValue={nextOrder} />
            </label>
            <label className="field field--wide">
              <span>Skills (one per line)</span>
              <textarea
                name="items"
                rows={5}
                required
                placeholder={'HTML5 & CSS3\nJavaScript\nReact'}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--sm">
              Add group
            </button>
          </div>
        </form>
      </details>

      <p className="hint panel-intro">
        Each group appears as a card in the public Skills section. Lower order numbers appear first.
      </p>

      <div className="crud-grid">
        {groups.map((group) => (
          <div className="panel crud-card" key={group.id}>
            <div className="crud-card__head">
              <span className="badge badge--neutral">Group #{group.id}</span>
              <span className="badge badge--muted">{splitLines(group.items).length} skills</span>
            </div>

            <form method="post" action={saveSkillGroupAction} className="form-stack">
              <input type="hidden" name="id" value={group.id} />
              <div className="field-grid">
                <label className="field">
                  <span>Title</span>
                  <input
                    type="text"
                    name="title"
                    defaultValue={group.title}
                    required
                    maxLength={120}
                  />
                </label>
                <label className="field field--small">
                  <span>Order</span>
                  <input type="number" name="sort_order" defaultValue={group.sort_order} />
                </label>
                <label className="field field--wide">
                  <span>Skills (one per line)</span>
                  <textarea
                    name="items"
                    rows={7}
                    required
                    defaultValue={splitLines(group.items).join('\n')}
                  />
                </label>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary btn--sm">
                  Save group
                </button>
              </div>
            </form>

            <form method="post" action={deleteSkillGroupAction}>
              <input type="hidden" name="id" value={group.id} />
              <button
                type="submit"
                className="btn btn--danger btn--sm"
                data-confirm="Delete this skill group?"
              >
                Delete
              </button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
