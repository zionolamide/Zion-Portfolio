import { redirect } from 'next/navigation';
import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { deleteServiceAction, saveServiceAction } from '@/lib/admin-actions';
import type { Service } from '@/lib/types';
import { firstParam, parseId, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface ServicesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminServicesPage({ searchParams }: ServicesPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const services = (res.data ?? []) as Service[];

  const editId = parseId(firstParam(sp.edit));
  const isNew = firstParam(sp.new) === '1';
  let editing: Service | null = null;

  if (editId > 0) {
    const found = services.find((service) => service.id === editId);
    if (!found) redirect('/admin/services?error=' + encodeURIComponent('That service could not be found.'));
    editing = found;
  } else if (isNew) {
    const nextOrder = services.reduce((max, service) => Math.max(max, service.sort_order), 0) + 1;
    editing = { id: 0, title: '', description: '', sort_order: nextOrder, is_visible: true };
  }

  return (
    <>
      <Notice
        notice={notice}
        error={error || res.error?.message}
        messages={{ saved: 'Service saved.', deleted: 'Service deleted.' }}
      />

      <div className="page-actions">
        <p className="hint panel-intro">
          Services appear in the public Services grid (the first visible service gets the featured
          card).
        </p>
        {!editing ? (
          <a className="btn btn--primary btn--sm" href="/admin/services?new=1">
            + Add service
          </a>
        ) : null}
      </div>

      {editing ? (
        <form method="post" action={saveServiceAction} className="panel crud-card form-stack">
          <input type="hidden" name="id" value={editing.id} />
          <div className="crud-card__head">
            <h2>{editing.id > 0 ? 'Edit service' : 'Add a new service'}</h2>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Title</span>
              <input
                type="text"
                name="title"
                defaultValue={editing.title}
                required
                maxLength={160}
              />
            </label>
            <label className="field field--small">
              <span>Order</span>
              <input type="number" name="sort_order" defaultValue={editing.sort_order} />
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
              {editing.id > 0 ? 'Save service' : 'Add service'}
            </button>
            <a className="btn btn--ghost btn--sm" href="/admin/services">
              Cancel
            </a>
          </div>
        </form>
      ) : null}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2>All services</h2>
            <p className="panel__sub">
              {services.length} total · hidden services stay saved but out of the public grid.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Service</th>
                <th>Visibility</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td className="cell-nowrap">{service.sort_order}</td>
                  <td>
                    <strong>{service.title}</strong>
                    <p className="cell-desc">{truncate(service.description, 130)}</p>
                  </td>
                  <td>
                    <span
                      className={`badge ${service.is_visible ? 'badge--success' : 'badge--muted'}`}
                    >
                      {service.is_visible ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="cell-actions">
                    <a className="btn btn--ghost btn--sm" href={`/admin/services?edit=${service.id}`}>
                      Edit
                    </a>
                    <form method="post" action={deleteServiceAction} className="inline-form">
                      <input type="hidden" name="id" value={service.id} />
                      <button
                        type="submit"
                        className="btn btn--danger btn--sm"
                        data-confirm="Delete this service?"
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
