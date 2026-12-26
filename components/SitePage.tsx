import { ContactForm } from '@/components/ContactForm';
import { Icon } from '@/components/Icon';
import { FILTER_DEFINITIONS, SERVICE_ICONS } from '@/lib/constants';
import type { ContactStatus, PortfolioItem, SiteData } from '@/lib/types';
import {
  filterGroup,
  linkDomain,
  linkPlatform,
  platformIconName,
  resolveMediaUrl,
  safeUrl,
  splitLines,
} from '@/lib/utils';

interface SitePageProps {
  data: SiteData;
  contact?: string;
  contactReason?: string;
}

const REASON_MESSAGES: Record<string, string> = {
  validation: 'Please check your name, email and message and try again.',
  rate: 'You have sent several messages recently. Please try again in a few minutes.',
  config: 'The contact form is not connected yet. Please email me directly instead.',
  server: 'Something went wrong sending your message. Please email me directly instead.',
};

function parseTags(tags: string | null | undefined): string[] {
  return (tags ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function AboutParagraphs({ text }: { text: string }) {
  const paragraphs = text
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .filter(Boolean);
  return (
    <>
      {paragraphs.map((paragraph, index) => {
        const lines = paragraph.split(/\r?\n/);
        return (
          <p key={index}>
            {lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {line}
                {lineIndex < lines.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}

export function SitePage({ data, contact, contactReason }: SitePageProps) {
  const { profile, skill_groups, experiences, education } = data;
  const visibleServices = data.services.filter((service) => service.is_visible);
  const visibleItems = data.portfolio_items.filter((item) => item.is_visible);

  const groups: Record<string, PortfolioItem[]> = {
    web: [],
    graphics: [],
    'video-social': [],
    'va-writing': [],
  };
  for (const item of visibleItems) {
    const group = filterGroup(item.category);
    if (groups[group]) groups[group].push(item);
  }

  const counts: Record<string, number> = {
    all: visibleItems.length,
    web: groups.web.length,
    graphics: groups.graphics.length,
    'video-social': groups['video-social'].length,
    'va-writing': groups['va-writing'].length,
  };

  const heroImage = resolveMediaUrl(profile.hero_image);
  const aboutImage = resolveMediaUrl(profile.about_image);
  const email = profile.email;
  const phone = profile.phone;
  const phoneHref = 'tel:' + phone.replace(/[^0-9+]/g, '');
  const linkedin = safeUrl(profile.linkedin_url);
  const github = safeUrl(profile.github_url);
  const year = new Date().getFullYear();

  let contactStatus: ContactStatus | null = null;
  if (contact === 'success') {
    contactStatus = {
      type: 'success',
      message: 'Thanks! Your message has been sent — I will get back to you soon.',
    };
  } else if (contact === 'error') {
    contactStatus = {
      type: 'error',
      message: REASON_MESSAGES[contactReason ?? 'server'] ?? REASON_MESSAGES.server,
    };
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header" data-site-header="">
        <div className="container header-inner">
          <a className="brand" href="#home" aria-label={`${profile.full_name} — home`}>
            <span className="brand-mark" aria-hidden="true">
              TZ
            </span>
            <span className="brand-text">
              <strong>{profile.full_name}</strong>
              <small>Web · Design · Content</small>
            </span>
          </a>

          <nav className="site-nav" id="site-nav" aria-label="Primary navigation">
            <a href="#work">Work</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#services">Services</a>
            <a href="#experience">Experience</a>
            <a href="#contact">Contact</a>
            <a className="btn btn--primary btn--sm" href="#contact">
              Let&apos;s talk
            </a>
          </nav>

          <button
            type="button"
            className="nav-toggle"
            aria-expanded={false}
            aria-controls="site-nav"
            aria-label="Open navigation menu"
            data-nav-toggle=""
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main id="main">
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-glow hero-glow--one" aria-hidden="true" />
          <div className="hero-glow hero-glow--two" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="hero-badge">
                <span className="status-dot" aria-hidden="true" /> Available for remote work &amp;
                freelance
              </p>
              <h1 className="hero-title">{profile.full_name}</h1>
              <p className="hero-roles">{profile.roles}</p>
              <p className="hero-desc">{profile.hero_description}</p>
              <p className="hero-location">
                <Icon name="pin" size={18} />
                <span>{profile.location}</span>
              </p>

              <div className="hero-actions">
                <a className="btn btn--primary btn--lg" href="#work">
                  View my work <Icon name="arrow" size={18} />
                </a>
                <a className="btn btn--ghost btn--lg" href="#contact">
                  Contact me
                </a>
              </div>

              <div className="hero-links" aria-label="Direct contact and social links">
                <a className="hero-link" href={`mailto:${email}`}>
                  <Icon name="mail" size={17} />
                  <span>{email}</span>
                </a>
                <a className="hero-link" href={phoneHref}>
                  <Icon name="phone" size={17} />
                  <span>{phone}</span>
                </a>
                {linkedin ? (
                  <a className="hero-link" href={linkedin} target="_blank" rel="noopener noreferrer">
                    <Icon name="linkedin" size={17} />
                    <span>LinkedIn</span>
                  </a>
                ) : null}
                {github ? (
                  <a className="hero-link" href={github} target="_blank" rel="noopener noreferrer">
                    <Icon name="github" size={17} />
                    <span>GitHub</span>
                  </a>
                ) : null}
              </div>

              <nav className="role-strip" aria-label="Jump to a role-specific view">
                <span className="role-strip__label">Jump to a role</span>
                <a className="role-chip" href="#web" data-role-link="web">
                  <Icon name="code" size={16} /> Web Development <Icon name="arrow" size={13} />
                </a>
                <a className="role-chip" href="#graphics" data-role-link="graphics">
                  <Icon name="pen" size={16} /> Digital Design <Icon name="arrow" size={13} />
                </a>
                <a className="role-chip" href="#video-social" data-role-link="video-social">
                  <Icon name="video" size={16} /> Content Creation <Icon name="arrow" size={13} />
                </a>
              </nav>
            </div>

            <div className="hero-visual">
              <div className="hero-orbit" aria-hidden="true" />
              <div className="hero-portrait-card">
                {heroImage ? (
                  <img
                    src={heroImage}
                    alt={`Portrait of ${profile.full_name}`}
                    width={1024}
                    height={1024}
                    fetchPriority="high"
                  />
                ) : (
                  <div className="hero-portrait-fallback" aria-hidden="true">
                    <span>TZ</span>
                  </div>
                )}

                <div className="hero-float hero-float--top">
                  <span className="hero-float__icon">
                    <Icon name="code" size={18} />
                  </span>
                  <div>
                    <strong>4+ years</strong>
                    <small>Building for the web</small>
                  </div>
                </div>
                <div className="hero-float hero-float--bottom">
                  <span className="hero-float__icon">
                    <Icon name="check" size={18} />
                  </span>
                  <div>
                    <strong>20+ projects</strong>
                    <small>Nigeria · Germany · India</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="section band-white" id="about">
          <div className="container about-grid">
            <div className="about-visual reveal">
              <div className="about-photo-frame">
                {aboutImage ? (
                  <img
                    src={aboutImage}
                    alt={`${profile.full_name} — portrait`}
                    loading="lazy"
                    width={1024}
                    height={1280}
                  />
                ) : (
                  <div className="hero-portrait-fallback" aria-hidden="true">
                    <span>TZ</span>
                  </div>
                )}
                <div className="about-location-badge">
                  <Icon name="globe" size={16} />
                  <span>{profile.location}</span>
                </div>
              </div>
            </div>

            <div className="about-copy">
              <div className="section-head section-head--left reveal">
                <p className="eyebrow">About me</p>
                <h2>A developer-designer who sees the whole picture.</h2>
              </div>

              <div className="about-body reveal">
                <AboutParagraphs text={profile.about_body} />
              </div>

              <dl className="fact-grid reveal">
                <div className="fact">
                  <dt>Education</dt>
                  <dd>
                    <Icon name="graduation" size={18} />
                    <span>{profile.about_degree}</span>
                  </dd>
                </div>
                <div className="fact">
                  <dt>Experience</dt>
                  <dd>
                    <Icon name="sparkle" size={18} />
                    <span>{profile.about_experience}</span>
                  </dd>
                </div>
                <div className="fact">
                  <dt>Projects</dt>
                  <dd>
                    <Icon name="globe" size={18} />
                    <span>{profile.about_projects}</span>
                  </dd>
                </div>
                <div className="fact">
                  <dt>Languages</dt>
                  <dd>
                    <Icon name="check" size={18} />
                    <span>{profile.about_languages}</span>
                  </dd>
                </div>
              </dl>

              <p className="availability-pill reveal">
                <Icon name="check" size={18} />
                <span>{profile.about_availability}</span>
              </p>
            </div>
          </div>
        </section>

        {/* SKILLS */}
        <section className="section" id="skills">
          <div className="container">
            <div className="section-head reveal">
              <div>
                <p className="eyebrow">Skills &amp; tools</p>
                <h2>A practical toolkit, from idea to launch.</h2>
              </div>
              <p className="section-head__sub">
                Ten focused skill groups spanning development, design, content, AI workflows and
                dependable digital support.
              </p>
            </div>

            <div className="skills-grid">
              {skill_groups.map((group, index) => (
                <article className="skill-card reveal" key={group.id}>
                  <div className="skill-card__top">
                    <span className="skill-card__num">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3>{group.title}</h3>
                  </div>
                  <ul className="skill-tags">
                    {splitLines(group.items).map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section className="section band-white" id="services">
          <div className="container">
            <div className="section-head reveal">
              <div>
                <p className="eyebrow">Services</p>
                <h2>How I can help your business grow online.</h2>
              </div>
              <p className="section-head__sub">
                From a single landing page to ongoing content, design and digital support — pick
                what you need.
              </p>
            </div>

            <div className="services-grid">
              {visibleServices.map((service, index) => (
                <article
                  className={`service-card reveal${index === 0 ? ' service-card--featured' : ''}`}
                  key={service.id}
                >
                  <div className="service-card__top">
                    <span className="service-card__icon">
                      <Icon name={SERVICE_ICONS[index % SERVICE_ICONS.length]} size={22} />
                    </span>
                    <span className="service-card__num">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* WORK / PORTFOLIO */}
        <section className="section" id="work">
          <div className="container">
            <div className="section-head reveal">
              <div>
                <p className="eyebrow">Selected work</p>
                <h2>Projects &amp; galleries.</h2>
              </div>
              <p className="section-head__sub">
                Live websites, design samples, video channels, social pages, writing and VA case
                studies. Filter by role to jump straight to what you need.
              </p>
            </div>

            <div className="filter-tabs reveal" role="group" aria-label="Filter projects by role">
              {FILTER_DEFINITIONS.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className={`filter-tab${filter.key === 'all' ? ' is-active' : ''}`}
                  data-filter={filter.key}
                  aria-pressed={filter.key === 'all'}
                >
                  {filter.short}
                  <span className="filter-tab__count">{counts[filter.key] ?? 0}</span>
                </button>
              ))}
            </div>

            <div className="work-groups" data-work-groups="">
              {groups.web.length > 0 ? (
                <div className="work-group" data-group="web">
                  <div className="work-group__head reveal">
                    <h3>Websites &amp; web apps</h3>
                    <span>
                      {groups.web.length} project{groups.web.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="work-grid work-grid--web">
                    {groups.web.map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const media = resolveMediaUrl(item.media_path);
                      const domain = itemUrl ? linkDomain(itemUrl) : '';
                      const tags = parseTags(item.tags);
                      const preview = media ? (
                        <img
                          className="preview-scroll"
                          src={media}
                          alt={`Preview of ${item.title}`}
                          loading="lazy"
                        />
                      ) : (
                        <span className="preview-fallback">
                          <strong>{item.title}</strong>
                          {itemUrl ? <small>{domain}</small> : null}
                        </span>
                      );

                      return (
                        <article
                          key={item.id}
                          className={`work-card work-card--web reveal${item.is_featured ? ' work-card--featured' : ''}`}
                        >
                          <div className="browser">
                            <div className="browser__bar" aria-hidden="true">
                              <span className="browser__dots">
                                <i />
                                <i />
                                <i />
                              </span>
                              <span className="browser__url">
                                <Icon name="globe" size={12} />
                                <span>{domain || 'project preview'}</span>
                              </span>
                              {itemUrl ? (
                                <span className="browser__ext">
                                  <Icon name="arrow" size={13} />
                                </span>
                              ) : null}
                            </div>
                            {itemUrl ? (
                              <a
                                className="browser__viewport"
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${item.title} in a new tab`}
                              >
                                {preview}
                                <span className="browser__hint">
                                  Hover to preview · Click to visit <Icon name="arrow" size={13} />
                                </span>
                              </a>
                            ) : (
                              <div className="browser__viewport">{preview}</div>
                            )}
                          </div>
                          <div className="work-card__body">
                            <div className="work-card__meta">
                              <span className="pill">
                                {item.category === 'github' ? 'GitHub / Code' : 'Websites & Web Apps'}
                              </span>
                              {itemUrl ? (
                                <a
                                  className="ext-link"
                                  href={itemUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Visit {domain} <Icon name="arrow" size={14} />
                                </a>
                              ) : null}
                            </div>
                            <h4>{item.title}</h4>
                            {item.description ? <p>{item.description}</p> : null}
                            {tags.length > 0 ? (
                              <ul className="tag-list">
                                {tags.map((tag) => (
                                  <li key={tag}>{tag}</li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {groups.graphics.length > 0 ? (
                <div className="work-group" data-group="graphics">
                  <div className="work-group__head reveal">
                    <h3>Digital design &amp; branding</h3>
                    <span>
                      {groups.graphics.length} project{groups.graphics.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="work-grid work-grid--gallery">
                    {groups.graphics.map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const media = resolveMediaUrl(item.media_path);
                      const tags = parseTags(item.tags);

                      return (
                        <article key={item.id} className="work-card work-card--graphic reveal">
                          {media ? (
                            <button
                              type="button"
                              className="gallery-media"
                              data-lightbox=""
                              data-lightbox-src={media}
                              data-lightbox-title={item.title}
                              data-lightbox-desc={item.description ?? ''}
                              aria-label={`View ${item.title} larger`}
                            >
                              <img src={media} alt={item.title} loading="lazy" />
                              <span className="gallery-zoom">
                                <Icon name="sparkle" size={15} /> View
                              </span>
                            </button>
                          ) : (
                            <div className="gallery-media gallery-media--empty">
                              <span>{item.title}</span>
                            </div>
                          )}
                          <div className="work-card__body">
                            <div className="work-card__meta">
                              <span className="pill">Graphic Design</span>
                              {itemUrl ? (
                                <a
                                  className="ext-link"
                                  href={itemUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  View project <Icon name="arrow" size={14} />
                                </a>
                              ) : null}
                            </div>
                            <h4>{item.title}</h4>
                            {item.description ? <p>{item.description}</p> : null}
                            {tags.length > 0 ? (
                              <ul className="tag-list">
                                {tags.map((tag) => (
                                  <li key={tag}>{tag}</li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {groups['video-social'].length > 0 ? (
                <div className="work-group" data-group="video-social">
                  <div className="work-group__head reveal">
                    <h3>Video channels &amp; social media</h3>
                    <span>
                      {groups['video-social'].length} project
                      {groups['video-social'].length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="work-grid work-grid--social">
                    {groups['video-social'].map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const tags = parseTags(item.tags);
                      const platform = itemUrl
                        ? linkPlatform(itemUrl)
                        : { name: 'Social', slug: 'web' };
                      const platformIcon = platformIconName(platform.slug);
                      const domain = itemUrl ? linkDomain(itemUrl) : '';

                      return (
                        <article key={item.id} className="work-card work-card--social reveal">
                          <div className={`social-banner platform--${platform.slug}`}>
                            <span className="social-banner__icon">
                              <Icon name={platformIcon} size={24} />
                            </span>
                            <span className="social-banner__platform">{platform.name}</span>
                            <span className="social-banner__handle">{domain}</span>
                          </div>
                          <div className="work-card__body">
                            <div className="work-card__meta">
                              <span className="pill">{platform.name}</span>
                            </div>
                            <h4>{item.title}</h4>
                            {item.description ? <p>{item.description}</p> : null}
                            {tags.length > 0 ? (
                              <ul className="tag-list">
                                {tags.map((tag) => (
                                  <li key={tag}>{tag}</li>
                                ))}
                              </ul>
                            ) : null}
                            {itemUrl ? (
                              <a
                                className="card-link"
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Icon name={platformIcon} size={16} />
                                <span>Open {platform.name}</span>
                                <Icon name="arrow" size={14} />
                              </a>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {groups['va-writing'].length > 0 ? (
                <div className="work-group" data-group="va-writing">
                  <div className="work-group__head reveal">
                    <h3>Writing, virtual assistance &amp; admin</h3>
                    <span>
                      {groups['va-writing'].length} project
                      {groups['va-writing'].length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="work-grid work-grid--text">
                    {groups['va-writing'].map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const tags = parseTags(item.tags);
                      const isWriting = item.category === 'writing';
                      const domain = itemUrl ? linkDomain(itemUrl) : '';

                      return (
                        <article key={item.id} className="work-card work-card--text reveal">
                          <div className="text-card__icon">
                            <Icon name={isWriting ? 'quote' : 'doc'} size={22} />
                          </div>
                          <div className="work-card__body">
                            <div className="work-card__meta">
                              <span className="pill">
                                {isWriting ? 'Writing' : 'Virtual Assistance'}
                              </span>
                            </div>
                            <h4>{item.title}</h4>
                            {item.description ? <p>{item.description}</p> : null}
                            {tags.length > 0 ? (
                              <ul className="tag-list">
                                {tags.map((tag) => (
                                  <li key={tag}>{tag}</li>
                                ))}
                              </ul>
                            ) : null}
                            {itemUrl ? (
                              <a
                                className="card-link"
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Icon name="arrow" size={15} />
                                <span>
                                  {isWriting ? 'Read on ' : 'View '}
                                  {domain}
                                </span>
                                <Icon name="arrow" size={13} />
                              </a>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            <div
              className="work-empty"
              data-work-empty=""
              hidden={visibleItems.length > 0}
            >
              <strong>Nothing published in this view yet.</strong>
              <p>Try another role tab — or check back soon for new work.</p>
            </div>
          </div>
        </section>

        {/* EXPERIENCE */}
        <section className="section band-white" id="experience">
          <div className="container">
            <div className="section-head reveal">
              <div>
                <p className="eyebrow">Experience</p>
                <h2>Where I&apos;ve worked &amp; what I&apos;ve built.</h2>
              </div>
              <p className="section-head__sub">
                Freelance and in-house roles across web development, design, content and digital
                operations.
              </p>
            </div>

            <ol className="timeline">
              {experiences.map((experience) => (
                <li className="timeline__item reveal" key={experience.id}>
                  <div className="timeline__marker" aria-hidden="true">
                    <span />
                  </div>
                  <div className="timeline__period">{experience.period_label}</div>
                  <div className="timeline__card">
                    <div className="timeline__head">
                      <h3>{experience.role_title}</h3>
                      <span className="timeline__company">{experience.company}</span>
                    </div>
                    <p>{experience.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* EDUCATION */}
        <section className="section" id="education">
          <div className="container education-grid">
            <div className="section-head section-head--left reveal">
              <p className="eyebrow">Education</p>
              <h2>The foundation behind the work.</h2>
              <p className="section-head__sub">
                Formal computer science training, sharpened by years of hands-on client projects.
              </p>
            </div>

            <div className="education-cards">
              {education.map((entry) => (
                <article className="education-card reveal" key={entry.id}>
                  <div className="education-card__icon">
                    <Icon name="graduation" size={26} />
                  </div>
                  <div>
                    <span className="pill">
                      {entry.period_label.trim() !== '' ? entry.period_label : 'Qualification'}
                    </span>
                    <h3>{entry.degree}</h3>
                    <p className="education-card__inst">{entry.institution}</p>
                    {entry.details.trim() !== '' ? (
                      <p className="education-card__details">{entry.details}</p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section className="section section--contact" id="contact">
          <div className="container">
            <div className="contact-shell reveal">
              <div className="contact-panel">
                <p className="eyebrow eyebrow--light">Contact</p>
                <h2>Have a project in mind? Let&apos;s build something great.</h2>
                <p className="contact-panel__sub">
                  Tell me about your website, brand or content goals — I usually reply within one
                  business day.
                </p>

                <ul className="contact-list">
                  <li>
                    <span className="contact-list__icon">
                      <Icon name="mail" size={18} />
                    </span>
                    <div>
                      <small>Email</small>
                      <a href={`mailto:${email}`}>{email}</a>
                    </div>
                  </li>
                  <li>
                    <span className="contact-list__icon">
                      <Icon name="phone" size={18} />
                    </span>
                    <div>
                      <small>Phone</small>
                      <a href={phoneHref}>{phone}</a>
                    </div>
                  </li>
                  <li>
                    <span className="contact-list__icon">
                      <Icon name="pin" size={18} />
                    </span>
                    <div>
                      <small>Location</small>
                      <span>{profile.location}</span>
                    </div>
                  </li>
                </ul>

                <div className="contact-socials">
                  {linkedin ? (
                    <a className="social-pill" href={linkedin} target="_blank" rel="noopener noreferrer">
                      <Icon name="linkedin" size={16} />
                      <span>LinkedIn</span>
                      <Icon name="arrow" size={13} />
                    </a>
                  ) : null}
                  {github ? (
                    <a className="social-pill" href={github} target="_blank" rel="noopener noreferrer">
                      <Icon name="github" size={16} />
                      <span>GitHub</span>
                      <Icon name="arrow" size={13} />
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="contact-form-wrap">
                <h3>Send a message</h3>
                <ContactForm initialStatus={contactStatus} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a className="brand" href="#home" aria-label={`${profile.full_name} — back to top`}>
              <span className="brand-mark" aria-hidden="true">
                TZ
              </span>
              <span className="brand-text">
                <strong>{profile.full_name}</strong>
                <small>Web · Design · Content</small>
              </span>
            </a>
            <p>{profile.roles}</p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#work">Work</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#services">Services</a>
            <a href="#experience">Experience</a>
            <a href="#contact">Contact</a>
          </nav>

          <div className="footer-meta">
            <span>
              © {year} {profile.full_name}. All rights reserved.
            </span>
            <a className="footer-admin" href="/admin">
              Admin
            </a>
          </div>
        </div>
      </footer>

      {/* Lightbox for graphic design samples */}
      <div className="lightbox" data-lightbox-modal="" hidden>
        <div className="lightbox__backdrop" data-lightbox-close="" />
        <figure className="lightbox__figure" role="dialog" aria-modal="true" aria-label="Enlarged project image">
          <button
            type="button"
            className="lightbox__close"
            data-lightbox-close=""
            aria-label="Close image viewer"
          >
            <Icon name="x" size={22} />
          </button>
          <img alt="" data-lightbox-img="" />
          <figcaption>
            <strong data-lightbox-caption="" />
            <span data-lightbox-text="" />
          </figcaption>
        </figure>
      </div>
    </>
  );
}
