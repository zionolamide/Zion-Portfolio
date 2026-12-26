import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { saveProfileAction } from '@/lib/admin-actions';
import type { Profile } from '@/lib/types';
import { firstParam, resolveMediaUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface ContentPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminContentPage({ searchParams }: ContentPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase.from('profile').select('*').eq('id', 1).maybeSingle();
  const profile = res.data as Profile | null;

  if (res.error || !profile) {
    return (
      <div className="alert alert--error" role="alert">
        {res.error?.message || 'Profile row is missing. Run supabase/seed.sql in the Supabase SQL editor.'}
      </div>
    );
  }

  const heroUrl = resolveMediaUrl(profile.hero_image);
  const aboutUrl = resolveMediaUrl(profile.about_image);

  return (
    <>
      <Notice notice={notice} error={error} messages={{ saved: 'Profile content saved.' }} />

      <form method="post" action={saveProfileAction} className="form-card">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Hero section</h2>
            <p className="panel__sub">
              The first thing recruiters see — name, role line, pitch and primary links.
            </p>
          </div>

          <div className="field-grid">
            <label className="field">
              <span>Full name</span>
              <input
                type="text"
                name="full_name"
                defaultValue={profile.full_name}
                required
                maxLength={120}
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                name="location"
                defaultValue={profile.location}
                required
                maxLength={120}
              />
            </label>
            <label className="field field--wide">
              <span>Roles line</span>
              <input
                type="text"
                name="roles"
                defaultValue={profile.roles}
                required
                maxLength={255}
              />
              <small>
                Shown beneath the name, e.g. “Web Developer, Digital Designer and Content Creator”.
              </small>
            </label>
            <label className="field field--wide">
              <span>Hero description</span>
              <textarea
                name="hero_description"
                rows={3}
                required
                defaultValue={profile.hero_description}
              />
            </label>
          </div>

          <div className="media-field">
            <div className="media-field__preview media-field__preview--portrait">
              {heroUrl ? (
                <img src={heroUrl} alt="Current hero portrait" />
              ) : (
                <span className="media-placeholder">No image</span>
              )}
            </div>
            <div className="media-field__controls">
              <label className="field">
                <span>Replace hero portrait</span>
                <input type="file" name="hero_image_file" accept="image/jpeg,image/png,image/webp" />
              </label>
              <p className="hint">
                JPG, PNG or WebP, max 8 MB. Uploads are resized (max 1920px), converted to WebP and
                stored in Supabase Storage under <code>pictures/</code>.
              </p>
              {heroUrl ? (
                <label className="check">
                  <input type="checkbox" name="remove_hero_image" value="1" /> Remove current hero
                  image
                </label>
              ) : null}
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>About section</h2>
            <p className="panel__sub">Credibility highlights and your story.</p>
          </div>

          <div className="field-grid">
            <label className="field">
              <span>Education highlight</span>
              <input
                type="text"
                name="about_degree"
                defaultValue={profile.about_degree}
                maxLength={255}
              />
            </label>
            <label className="field">
              <span>Experience highlight</span>
              <input
                type="text"
                name="about_experience"
                defaultValue={profile.about_experience}
                maxLength={255}
              />
            </label>
            <label className="field">
              <span>Projects highlight</span>
              <input
                type="text"
                name="about_projects"
                defaultValue={profile.about_projects}
                maxLength={255}
              />
            </label>
            <label className="field">
              <span>Languages highlight</span>
              <input
                type="text"
                name="about_languages"
                defaultValue={profile.about_languages}
                maxLength={255}
              />
            </label>
            <label className="field field--wide">
              <span>Availability line</span>
              <input
                type="text"
                name="about_availability"
                defaultValue={profile.about_availability}
                maxLength={255}
              />
            </label>
            <label className="field field--wide">
              <span>About body</span>
              <textarea
                name="about_body"
                rows={9}
                required
                defaultValue={profile.about_body}
              />
              <small>Separate paragraphs with a blank line. Line breaks are preserved.</small>
            </label>
          </div>

          <div className="media-field">
            <div className="media-field__preview media-field__preview--portrait">
              {aboutUrl ? (
                <img src={aboutUrl} alt="Current about photo" />
              ) : (
                <span className="media-placeholder">No image</span>
              )}
            </div>
            <div className="media-field__controls">
              <label className="field">
                <span>Replace about photo</span>
                <input type="file" name="about_image_file" accept="image/jpeg,image/png,image/webp" />
              </label>
              <p className="hint">
                JPG, PNG or WebP, max 8 MB. Stored in Supabase Storage under <code>pictures/</code>.
              </p>
              {aboutUrl ? (
                <label className="check">
                  <input type="checkbox" name="remove_about_image" value="1" /> Remove current about
                  image
                </label>
              ) : null}
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Contact details</h2>
            <p className="panel__sub">Used in the hero link row, contact panel and footer.</p>
          </div>

          <div className="field-grid">
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                defaultValue={profile.email}
                required
                maxLength={190}
              />
            </label>
            <label className="field">
              <span>Phone number</span>
              <input
                type="text"
                name="phone"
                defaultValue={profile.phone}
                required
                maxLength={60}
              />
            </label>
            <label className="field">
              <span>LinkedIn URL</span>
              <input
                type="url"
                name="linkedin_url"
                defaultValue={profile.linkedin_url}
                maxLength={255}
                placeholder="https://www.linkedin.com/in/..."
              />
            </label>
            <label className="field">
              <span>GitHub URL</span>
              <input
                type="url"
                name="github_url"
                defaultValue={profile.github_url}
                maxLength={255}
                placeholder="https://github.com/..."
              />
            </label>
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Save changes
          </button>
          <a className="btn btn--ghost" href="/" target="_blank" rel="noopener noreferrer">
            Preview site ↗
          </a>
        </div>
      </form>
    </>
  );
}
