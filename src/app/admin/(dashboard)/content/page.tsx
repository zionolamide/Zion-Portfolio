import { Notice } from '@/components/admin/Notice';
import { requireAdmin } from '@/lib/admin';
import { saveProfileSectionAction } from '@/lib/admin-actions';
import type { ProfileSectionRow } from '@/lib/types';
import { firstParam, resolveMediaUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface ContentPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function detailText(details: Record<string, unknown> | null | undefined, key: string): string {
  const value = details?.[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

export default async function AdminContentPage({ searchParams }: ContentPageProps) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const notice = firstParam(sp.notice) || undefined;
  const error = firstParam(sp.error) || undefined;

  const res = await supabase
    .from('profile_sections')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  const sections = (res.data ?? []) as ProfileSectionRow[];

  const hero = sections.find((section) => section.section_key === 'hero');
  const about = sections.find((section) => section.section_key === 'about');
  const contact = sections.find((section) => section.section_key === 'contact');

  if (res.error || !hero || !about || !contact) {
    return (
      <div className="alert alert--error" role="alert">
        {res.error?.message ||
          'Profile sections are missing. Run supabase/schema.sql then supabase/seed.sql in the Supabase SQL editor.'}
      </div>
    );
  }

  const heroDetails = hero.metadata ?? {};
  const aboutDetails = about.metadata ?? {};
  const heroImageUrl = resolveMediaUrl(detailText(heroDetails, 'hero_image'));
  const aboutImageUrl = resolveMediaUrl(detailText(aboutDetails, 'about_image'));

  return (
    <>
      <Notice
        notice={notice}
        error={error}
        messages={{ saved: 'Profile section saved.' }}
      />

      <div className="space-y-5">
        {/* HERO */}
        <form method="post" action={saveProfileSectionAction} className="form-card">
          <input type="hidden" name="section_key" value="hero" />
          <section className="form-section">
            <div className="form-section__head">
              <h2>Hero section</h2>
              <p className="panel__sub">
                Stored in <code>profile_sections</code> under <code>hero</code> - name, role line,
                pitch, contact links and portrait.
              </p>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Full name</span>
                <input
                  type="text"
                  name="title"
                  defaultValue={hero.title ?? ''}
                  required
                  maxLength={120}
                />
              </label>
              <label className="field">
                <span>Location</span>
                <input
                  type="text"
                  name="location"
                  defaultValue={detailText(heroDetails, 'location')}
                  required
                  maxLength={120}
                />
              </label>
              <label className="field field--wide">
                <span>Roles line</span>
                <input
                  type="text"
                  name="subtitle"
                  defaultValue={detailText(heroDetails, 'roles')}
                  required
                  maxLength={255}
                />
                <small>
                  Shown beneath the name, e.g. “Web Developer, Digital Designer and Content
                  Creator”.
                </small>
              </label>
              <label className="field field--wide">
                <span>Hero description</span>
                <textarea name="body" rows={3} required defaultValue={hero.content ?? ''} />
              </label>
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  defaultValue={detailText(heroDetails, 'email')}
                  required
                  maxLength={190}
                />
              </label>
              <label className="field">
                <span>Phone number</span>
                <input
                  type="text"
                  name="phone"
                  defaultValue={detailText(heroDetails, 'phone')}
                  required
                  maxLength={60}
                />
              </label>
              <label className="field">
                <span>LinkedIn URL</span>
                <input
                  type="url"
                  name="linkedin_url"
                  defaultValue={detailText(heroDetails, 'linkedin_url')}
                  maxLength={255}
                  placeholder="https://www.linkedin.com/in/..."
                />
              </label>
              <label className="field">
                <span>GitHub URL</span>
                <input
                  type="url"
                  name="github_url"
                  defaultValue={detailText(heroDetails, 'github_url')}
                  maxLength={255}
                  placeholder="https://github.com/..."
                />
              </label>
            </div>

            <div className="media-field">
              <div className="media-field__preview media-field__preview--portrait">
                {heroImageUrl ? (
                  <img src={heroImageUrl} alt="Current hero portrait" />
                ) : (
                  <span className="media-placeholder">No image</span>
                )}
              </div>
              <div className="media-field__controls">
                <label className="field">
                  <span>Replace hero portrait</span>
                  <input
                    type="file"
                    name="hero_image_file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
                <p className="hint">
                  JPG, PNG or WebP, max 8 MB. Resized to 1920px, converted to WebP and uploaded to
                  the <code>portfolio-assets</code> bucket under <code>pictures/</code>.
                </p>
                {heroImageUrl ? (
                  <label className="check">
                    <input type="checkbox" name="remove_hero_image" value="1" /> Remove current hero
                    image
                  </label>
                ) : null}
              </div>
            </div>
          </section>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              Save hero section
            </button>
          </div>
        </form>

        {/* ABOUT */}
        <form method="post" action={saveProfileSectionAction} className="form-card">
          <input type="hidden" name="section_key" value="about" />
          <section className="form-section">
            <div className="form-section__head">
              <h2>About section</h2>
              <p className="panel__sub">
                Stored in <code>profile_sections</code> under <code>about</code> - heading, story
                and credibility highlights.
              </p>
            </div>

            <div className="field-grid">
              <label className="field field--wide">
                <span>About heading</span>
                <input
                  type="text"
                  name="title"
                  defaultValue={about.title ?? ''}
                  required
                  maxLength={180}
                />
              </label>
              <label className="field field--wide">
                <span>About body</span>
                <textarea name="body" rows={9} required defaultValue={about.content ?? ''} />
                <small>Separate paragraphs with a blank line. Line breaks are preserved.</small>
              </label>
              <label className="field">
                <span>Education highlight</span>
                <input
                  type="text"
                  name="about_degree"
                  defaultValue={detailText(aboutDetails, 'about_degree')}
                  maxLength={255}
                />
              </label>
              <label className="field">
                <span>Experience highlight</span>
                <input
                  type="text"
                  name="about_experience"
                  defaultValue={detailText(aboutDetails, 'about_experience')}
                  maxLength={255}
                />
              </label>
              <label className="field">
                <span>Projects highlight</span>
                <input
                  type="text"
                  name="about_projects"
                  defaultValue={detailText(aboutDetails, 'about_projects')}
                  maxLength={255}
                />
              </label>
              <label className="field">
                <span>Languages highlight</span>
                <input
                  type="text"
                  name="about_languages"
                  defaultValue={detailText(aboutDetails, 'about_languages')}
                  maxLength={255}
                />
              </label>
              <label className="field field--wide">
                <span>Availability line</span>
                <input
                  type="text"
                  name="about_availability"
                  defaultValue={detailText(aboutDetails, 'about_availability')}
                  maxLength={255}
                />
              </label>
            </div>

            <div className="media-field">
              <div className="media-field__preview media-field__preview--portrait">
                {aboutImageUrl ? (
                  <img src={aboutImageUrl} alt="Current about photo" />
                ) : (
                  <span className="media-placeholder">No image</span>
                )}
              </div>
              <div className="media-field__controls">
                <label className="field">
                  <span>Replace about photo</span>
                  <input
                    type="file"
                    name="about_image_file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
                <p className="hint">
                  JPG, PNG or WebP, max 8 MB. Uploaded to the <code>portfolio-assets</code> bucket
                  under <code>pictures/</code>.
                </p>
                {aboutImageUrl ? (
                  <label className="check">
                    <input type="checkbox" name="remove_about_image" value="1" /> Remove current
                    about image
                  </label>
                ) : null}
              </div>
            </div>
          </section>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              Save about section
            </button>
          </div>
        </form>

        {/* CONTACT */}
        <form method="post" action={saveProfileSectionAction} className="form-card">
          <input type="hidden" name="section_key" value="contact" />
          <section className="form-section">
            <div className="form-section__head">
              <h2>Contact section</h2>
              <p className="panel__sub">
                Stored in <code>profile_sections</code> under <code>contact</code> - the heading
                and introduction beside the form. Email, phone, location and social links are
                edited in the Hero section.
              </p>
            </div>

            <div className="field-grid">
              <label className="field field--wide">
                <span>Contact heading</span>
                <input
                  type="text"
                  name="title"
                  defaultValue={contact.title ?? ''}
                  required
                  maxLength={180}
                />
              </label>
              <label className="field field--wide">
                <span>Contact subheading</span>
                <textarea name="subtitle" rows={3} required defaultValue={contact.content ?? ''} />
              </label>
            </div>
          </section>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              Save contact section
            </button>
            <a className="btn btn--ghost" href="/" target="_blank" rel="noopener noreferrer">
              Preview site ↗
            </a>
          </div>
        </form>
      </div>
    </>
  );
}
