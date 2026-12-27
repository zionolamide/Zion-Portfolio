import { savePortfolioItemAction } from '@/lib/admin-actions';
import { CATEGORY_KEYS, PORTFOLIO_CATEGORIES } from '@/lib/constants';
import type { PortfolioItem } from '@/lib/types';
import { resolveMediaUrl } from '@/lib/utils';

interface PortfolioFormProps {
  item: PortfolioItem;
  error?: string;
}

export function PortfolioForm({ item, error }: PortfolioFormProps) {
  const isEdit = item.id > 0;
  const mediaUrl = resolveMediaUrl(item.media_path);

  return (
    <form
      method="post"
      action={savePortfolioItemAction}
      className="panel crud-card"
      id="item-form"
    >
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="existing_media" value={item.media_path ?? ''} />

      <div className="crud-card__head">
        <h2>{isEdit ? 'Edit portfolio item' : 'Add a portfolio item'}</h2>
        <div className="badge-row">
          {item.needs_url ? <span className="badge badge--warning">Needs direct URL</span> : null}
          {!item.is_visible ? <span className="badge badge--muted">Hidden draft</span> : null}
        </div>
      </div>

      {error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="field-grid">
        <label className="field field--wide">
          <span>Title</span>
          <input
            type="text"
            name="title"
            defaultValue={item.title}
            required
            maxLength={200}
            placeholder="e.g. Brand For You"
          />
        </label>
        <label className="field">
          <span>Category</span>
          <select name="category" defaultValue={item.category} required>
            {CATEGORY_KEYS.map((key) => (
              <option key={key} value={key}>
                {PORTFOLIO_CATEGORIES[key]}
              </option>
            ))}
          </select>
        </label>
        <label className="field field--small">
          <span>Order</span>
          <input type="number" name="sort_order" defaultValue={item.sort_order} />
        </label>
        <label className="field field--wide">
          <span>
            External URL <em className="optional">(optional)</em>
          </span>
          <input
            type="text"
            name="url"
            defaultValue={item.url ?? ''}
            maxLength={500}
            placeholder="https://example.com"
          />
          <small>
            Links open in a new tab. If you only have a short link (e.g. shorturl.at/…), tick
            “Needs direct URL” so it stays flagged in the admin until replaced.
          </small>
        </label>
        <label className="field field--wide">
          <span>
            Description <em className="optional">(optional)</em>
          </span>
          <textarea
            name="description"
            rows={3}
            maxLength={10000}
            defaultValue={item.description ?? ''}
          />
        </label>
        <label className="field field--wide">
          <span>
            Tags <em className="optional">(comma separated)</em>
          </span>
          <input
            type="text"
            name="tags"
            defaultValue={item.tags ?? ''}
            maxLength={255}
            placeholder="Web App, React, Design"
          />
        </label>
      </div>

      <div className="check-row">
        <label className="check">
          <input type="checkbox" name="is_visible" value="1" defaultChecked={item.is_visible} />
          <span>
            <strong>Visible</strong> — show on the public site
          </span>
        </label>
        <label className="check">
          <input type="checkbox" name="is_featured" value="1" defaultChecked={item.is_featured} />
          <span>
            <strong>Featured</strong> — highlight this item
          </span>
        </label>
        <label className={`check${item.needs_url ? ' check--warning' : ''}`}>
          <input type="checkbox" name="needs_url" value="1" defaultChecked={item.needs_url} />
          <span>
            <strong>Needs direct URL</strong> — flag in admin until replaced
          </span>
        </label>
      </div>

      <div className="media-field">
        <div className="media-field__preview">
          {mediaUrl ? (
            <img src={mediaUrl} alt="Current item image" />
          ) : (
            <span className="media-placeholder">No image</span>
          )}
        </div>
        <div className="media-field__controls">
          <label className="field">
            <span>{mediaUrl ? 'Replace image / preview' : 'Upload image / preview'}</span>
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
          </label>
          <p className="hint">
            JPG, PNG or WebP — max 8 MB, resized to 1920px and compressed to WebP. Uploaded to the
            Supabase Storage <code>portfolio-assets</code> bucket under <code>pictures/</code>,{' '}
            <code>graphics/</code>, <code>va/</code> or <code>previews/</code>.
          </p>
          {mediaUrl ? (
            <label className="check">
              <input type="checkbox" name="remove_media" value="1" /> Remove current image
            </label>
          ) : null}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--sm">
          {isEdit ? 'Save item' : 'Add item'}
        </button>
        <a className="btn btn--ghost btn--sm" href="/admin/portfolio">
          Cancel
        </a>
      </div>
    </form>
  );
}
