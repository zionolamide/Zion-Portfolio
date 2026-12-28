import { ContactForm } from '@/components/ContactForm';
import { FILTER_DEFINITIONS } from '@/lib/constants';
import type { ContactStatus, PortfolioItem, SiteData } from '@/lib/types';
import {
  filterGroup,
  linkDomain,
  linkPlatform,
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-serif text-4xl leading-none tracking-tight text-[#111318] sm:text-5xl">
      {children}
    </h2>
  );
}

export function SitePage({ data, contact, contactReason }: SitePageProps) {
  const { profile, skill_groups, services, experiences, education } = data;
  const visibleServices = services.filter((service) => service.is_visible);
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
      message: 'Thanks! Your message has been sent. I will get back to you soon.',
    };
  } else if (contact === 'error') {
    contactStatus = {
      type: 'error',
      message: REASON_MESSAGES[contactReason ?? 'server'] ?? REASON_MESSAGES.server,
    };
  }

  const navLinkClass =
    'px-2 py-2 text-sm text-neutral-600 transition-colors hover:text-[#111318] md:px-0 md:py-0';

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111318]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:bg-[#111318] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <header
        data-site-header=""
        className="sticky top-0 z-50 border-b border-neutral-200 bg-[#FAFAFA]/90 backdrop-blur-md transition-colors"
      >
        <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 py-4 sm:px-8">
          <a href="#home" className="font-serif text-xl leading-none tracking-tight">
            {profile.full_name}
          </a>

          <nav
            id="site-nav"
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm md:flex"
          >
            <a className={navLinkClass} href="#work">
              Work
            </a>
            <a className={navLinkClass} href="#about">
              About
            </a>
            <a className={navLinkClass} href="#skills">
              Skills
            </a>
            <a className={navLinkClass} href="#services">
              Services
            </a>
            <a className={navLinkClass} href="#experience">
              Experience
            </a>
            <a className={navLinkClass} href="#contact">
              Contact
            </a>
            <a
              className="inline-flex items-center justify-center rounded-full bg-[#6D4AFF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#5736E8]"
              href="#contact"
            >
              Let&apos;s talk
            </a>
          </nav>

          <button
            type="button"
            className="inline-flex h-9 w-9 flex-col items-center justify-center gap-[5px] border border-neutral-300 md:hidden"
            aria-expanded={false}
            aria-controls="site-nav"
            aria-label="Open navigation menu"
            data-nav-toggle=""
          >
            <span className="h-px w-4 bg-[#111318]" />
            <span className="h-px w-4 bg-[#111318]" />
          </button>
        </div>
      </header>

      <main id="main">
        {/* HERO */}
        <section id="home" className="scroll-mt-24 border-b border-neutral-200">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20 md:grid-cols-[1.15fr_0.85fr] md:items-end">
            <div>
              <p className="mb-8 inline-flex items-center gap-2 text-sm text-neutral-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Available for remote work and freelance projects
              </p>

              <h1 className="font-serif text-6xl leading-[0.9] tracking-[-0.02em] text-[#111318] sm:text-7xl lg:text-8xl">
                {profile.full_name}
              </h1>

              <p className="mt-7 max-w-2xl text-lg leading-snug text-neutral-700 sm:text-xl">
                {profile.roles}
              </p>

              <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
                {profile.hero_description}
              </p>

              <p className="mt-4 text-sm text-neutral-500">{profile.location}</p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <a
                  href="#work"
                  className="inline-flex items-center justify-center rounded-full bg-[#6D4AFF] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#5736E8]"
                >
                  View my work
                </a>
                <a
                  href="#contact"
                  className="border-b border-[#111318] pb-1 text-sm font-medium text-[#111318] transition-opacity hover:opacity-70"
                >
                  Contact me
                </a>
              </div>

              <div
                className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-600"
                aria-label="Direct contact and social links"
              >
                <a className="hover:text-[#111318] hover:underline" href={`mailto:${email}`}>
                  {email}
                </a>
                <a className="hover:text-[#111318] hover:underline" href={phoneHref}>
                  {phone}
                </a>
                {linkedin ? (
                  <a
                    className="hover:text-[#111318] hover:underline"
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn ↗
                  </a>
                ) : null}
                {github ? (
                  <a
                    className="hover:text-[#111318] hover:underline"
                    href={github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub ↗
                  </a>
                ) : null}
              </div>

              <nav
                className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-neutral-200 pt-5 text-sm"
                aria-label="Jump to a role-specific view"
              >
                <span className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                  Browse by role
                </span>
                <a
                  className="text-[#111318] underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-[#111318]"
                  href="#web"
                  data-role-link="web"
                >
                  Web Development ↗
                </a>
                <a
                  className="text-[#111318] underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-[#111318]"
                  href="#graphics"
                  data-role-link="graphics"
                >
                  Digital Design ↗
                </a>
                <a
                  className="text-[#111318] underline decoration-neutral-300 underline-offset-4 transition-colors hover:decoration-[#111318]"
                  href="#video-social"
                  data-role-link="video-social"
                >
                  Content Creation ↗
                </a>
              </nav>
            </div>

            <figure className="md:justify-self-end md:w-full md:max-w-sm">
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={`Portrait of ${profile.full_name}`}
                  width={1024}
                  height={1024}
                  fetchPriority="high"
                  className="aspect-[4/5] w-full bg-neutral-100 object-cover object-center"
                />
              ) : (
                <div
                  className="flex aspect-[4/5] w-full items-center justify-center bg-neutral-100 font-serif text-6xl text-neutral-400"
                  aria-hidden="true"
                >
                  TZ
                </div>
              )}
              <figcaption className="mt-3 flex items-center justify-between text-xs text-neutral-500">
                <span>Lagos, Nigeria</span>
                <span>Working remotely</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ABOUT */}
        <section id="about" className="scroll-mt-24 border-b border-neutral-200 bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>{profile.about_heading}</SectionTitle>

            <div className="mt-10 grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
              <div>
                {aboutImage ? (
                  <img
                    src={aboutImage}
                    alt={`${profile.full_name} portrait`}
                    loading="lazy"
                    width={1024}
                    height={1280}
                    className="aspect-[4/5] w-full bg-neutral-100 object-cover object-center"
                  />
                ) : (
                  <div
                    className="flex aspect-[4/5] w-full items-center justify-center bg-neutral-100 font-serif text-6xl text-neutral-400"
                    aria-hidden="true"
                  >
                    TZ
                  </div>
                )}
              </div>

              <div>
                <div className="space-y-4 text-[15px] leading-7 text-neutral-600">
                  <AboutParagraphs text={profile.about_body} />
                </div>

                <dl className="mt-9 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                  <div className="border-t border-neutral-200 py-3.5">
                    <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                      Education
                    </dt>
                    <dd className="mt-1 text-sm text-[#111318]">{profile.about_degree}</dd>
                  </div>
                  <div className="border-t border-neutral-200 py-3.5">
                    <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                      Experience
                    </dt>
                    <dd className="mt-1 text-sm text-[#111318]">{profile.about_experience}</dd>
                  </div>
                  <div className="border-t border-neutral-200 py-3.5">
                    <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                      Projects
                    </dt>
                    <dd className="mt-1 text-sm text-[#111318]">{profile.about_projects}</dd>
                  </div>
                  <div className="border-t border-neutral-200 py-3.5">
                    <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                      Languages
                    </dt>
                    <dd className="mt-1 text-sm text-[#111318]">{profile.about_languages}</dd>
                  </div>
                </dl>

                <p className="mt-8 border-l-2 border-[#111318] pl-4 text-sm leading-6 text-neutral-700">
                  {profile.about_availability}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SKILLS */}
        <section id="skills" className="scroll-mt-24 border-b border-neutral-200">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>Technical Skills &amp; Tools</SectionTitle>

            <div className="mt-10 border-b border-neutral-200">
              {skill_groups.map((group) => (
                <div
                  key={group.id}
                  className="grid gap-2 border-t border-neutral-200 py-5 md:grid-cols-[220px_1fr] md:gap-10"
                >
                  <h3 className="text-sm font-semibold text-[#111318]">{group.title}</h3>
                  <p className="text-[15px] leading-7 text-neutral-600">
                    {splitLines(group.items).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section id="services" className="scroll-mt-24 border-b border-neutral-200 bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>Services</SectionTitle>

            <div className="mt-10 grid gap-x-14 md:grid-cols-2">
              {visibleServices.map((service, index) => (
                <article key={service.id} className="border-b border-neutral-200 py-6">
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-neutral-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-base font-semibold leading-snug text-[#111318]">
                      {service.title}
                    </h3>
                  </div>
                  <p className="mt-2 pl-8 text-sm leading-6 text-neutral-600">
                    {service.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* WORK */}
        <section id="work" className="scroll-mt-24 border-b border-neutral-200">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>Selected Work</SectionTitle>
            <p className="mt-4 max-w-2xl text-[15px] leading-7 text-neutral-600">
              Live websites, graphic design samples, video channels, social pages, writing and
              virtual assistance case studies. Filter by role to jump to the work you need.
            </p>

            <div
              className="mt-8 flex flex-wrap gap-2"
              role="group"
              aria-label="Filter projects by role"
            >
              {FILTER_DEFINITIONS.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className="filter-tab inline-flex items-center gap-2 border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-600 transition-colors hover:border-neutral-500 hover:text-[#111318]"
                  data-filter={filter.key}
                  aria-pressed={filter.key === 'all'}
                >
                  {filter.short}
                  <span className="filter-tab__count inline-flex min-w-5 items-center justify-center bg-neutral-100 px-1.5 py-0.5 text-[11px] leading-none text-neutral-600">
                    {counts[filter.key] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-14 space-y-16" data-work-groups="">
              {/* Web */}
              {groups.web.length > 0 ? (
                <div className="work-group" data-group="web">
                  <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
                    <h3 className="font-serif text-2xl text-[#111318]">Websites &amp; Web Apps</h3>
                    <span className="text-xs text-neutral-500">
                      {groups.web.length} project{groups.web.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="grid gap-x-8 gap-y-12 md:grid-cols-2">
                    {groups.web.map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const mediaUrl = resolveMediaUrl(item.media_path);
                      const domain = itemUrl ? linkDomain(itemUrl) : '';
                      const tags = parseTags(item.tags);
                      const categoryText =
                        item.category === 'github' ? 'GitHub / Code' : 'Website';

                      if (!mediaUrl) {
                        return (
                          <article
                            key={item.id}
                            className="flex min-h-[260px] flex-col justify-between border-t-2 border-[#111318] bg-white p-6"
                          >
                            <div>
                              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
                                {categoryText}
                              </p>
                              <h4 className="mt-3 font-serif text-3xl leading-tight text-[#111318]">
                                {item.title}
                              </h4>
                              {item.description ? (
                                <p className="mt-3 max-w-md text-sm leading-6 text-neutral-600">
                                  {item.description}
                                </p>
                              ) : null}
                            </div>
                            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
                              <span className="text-sm text-neutral-500">
                                {domain || 'Project link'}
                              </span>
                              {itemUrl ? (
                                <a
                                  href={itemUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 border border-neutral-900 px-3 py-1.5 text-xs font-medium text-[#111318] transition-colors hover:bg-[#111318] hover:text-white"
                                >
                                  Live Site ↗
                                </a>
                              ) : null}
                            </div>
                          </article>
                        );
                      }

                      const image = (
                        <img
                          src={mediaUrl}
                          alt={`${item.title} website screenshot`}
                          loading="lazy"
                          className="preview-img h-[300px] w-full object-cover object-top transition-[object-position] duration-[3000ms] ease-in-out group-hover:object-bottom sm:h-[340px]"
                        />
                      );

                      return (
                        <article key={item.id} className="group flex flex-col">
                          {itemUrl ? (
                            <a
                              href={itemUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${item.title} live site`}
                              className="block overflow-hidden border border-neutral-200 bg-white"
                            >
                              {image}
                            </a>
                          ) : (
                            <div className="overflow-hidden border border-neutral-200 bg-white">
                              {image}
                            </div>
                          )}

                          <div className="mt-4 flex flex-1 flex-col">
                            <div className="flex items-start justify-between gap-4">
                              <h4 className="font-serif text-2xl leading-tight text-[#111318]">
                                {item.title}
                              </h4>
                              {itemUrl ? (
                                <a
                                  href={itemUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 border border-neutral-900 px-3 py-1.5 text-xs font-medium text-[#111318] transition-colors hover:bg-[#111318] hover:text-white"
                                >
                                  Live Site ↗
                                </a>
                              ) : null}
                            </div>
                            {item.description ? (
                              <p className="mt-2 max-w-prose text-sm leading-6 text-neutral-600">
                                {item.description}
                              </p>
                            ) : null}
                            <p className="mt-3 text-xs text-neutral-500">
                              {domain}
                              {tags.length > 0 ? ` · ${tags.join(', ')}` : ''}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Graphics */}
              {groups.graphics.length > 0 ? (
                <div className="work-group" data-group="graphics">
                  <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
                    <h3 className="font-serif text-2xl text-[#111318]">
                      Graphic Design &amp; Branding
                    </h3>
                    <span className="text-xs text-neutral-500">
                      {groups.graphics.length} project
                      {groups.graphics.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {groups.graphics.map((item) => {
                      const mediaUrl = resolveMediaUrl(item.media_path);
                      const tags = parseTags(item.tags);
                      const itemUrl = safeUrl(item.url);
                      return (
                        <article key={item.id}>
                          {mediaUrl ? (
                            <button
                              type="button"
                              className="group block w-full overflow-hidden border border-neutral-200 bg-white"
                              data-lightbox=""
                              data-lightbox-src={mediaUrl}
                              data-lightbox-title={item.title}
                              data-lightbox-desc={item.description ?? ''}
                              aria-label={`View ${item.title} larger`}
                            >
                              <img
                                src={mediaUrl}
                                alt={item.title}
                                loading="lazy"
                                className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                              />
                            </button>
                          ) : (
                            <div className="flex aspect-[4/3] w-full items-center justify-center border border-neutral-200 bg-white p-6 text-center font-serif text-2xl text-neutral-400">
                              {item.title}
                            </div>
                          )}
                          <h4 className="mt-3 text-sm font-semibold text-[#111318]">
                            {item.title}
                          </h4>
                          {tags.length > 0 ? (
                            <p className="mt-1 text-xs text-neutral-500">{tags.join(', ')}</p>
                          ) : null}
                          {itemUrl ? (
                            <a
                              href={itemUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block text-xs font-medium text-[#111318] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#111318]"
                            >
                              View project ↗
                            </a>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Video & Social */}
              {groups['video-social'].length > 0 ? (
                <div className="work-group" data-group="video-social">
                  <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
                    <h3 className="font-serif text-2xl text-[#111318]">
                      Video Channels &amp; Social Media
                    </h3>
                    <span className="text-xs text-neutral-500">
                      {groups['video-social'].length} project
                      {groups['video-social'].length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="grid gap-x-12 md:grid-cols-2">
                    {groups['video-social'].map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const tags = parseTags(item.tags);
                      const platform = itemUrl ? linkPlatform(itemUrl) : { name: 'Social', slug: 'web' };
                      const domain = itemUrl ? linkDomain(itemUrl) : '';

                      return (
                        <article key={item.id} className="border-t border-neutral-200 py-5">
                          <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.16em] text-neutral-500">
                            <span>{platform.name}</span>
                            <span className="normal-case tracking-normal">{domain}</span>
                          </div>
                          <h4 className="mt-2 text-base font-semibold leading-snug text-[#111318]">
                            {item.title}
                          </h4>
                          {item.description ? (
                            <p className="mt-1.5 text-sm leading-6 text-neutral-600">
                              {item.description}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            {itemUrl ? (
                              <a
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sm font-medium text-[#111318] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#111318]"
                              >
                                Open {platform.name} ↗
                              </a>
                            ) : (
                              <span />
                            )}
                            {tags.length > 0 ? (
                              <span className="text-xs text-neutral-500">{tags.join(', ')}</span>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Writing & VA */}
              {groups['va-writing'].length > 0 ? (
                <div className="work-group" data-group="va-writing">
                  <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
                    <h3 className="font-serif text-2xl text-[#111318]">
                      Writing, Virtual Assistance &amp; Admin
                    </h3>
                    <span className="text-xs text-neutral-500">
                      {groups['va-writing'].length} project
                      {groups['va-writing'].length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="grid gap-x-12 md:grid-cols-2">
                    {groups['va-writing'].map((item) => {
                      const itemUrl = safeUrl(item.url);
                      const tags = parseTags(item.tags);
                      const isWriting = item.category === 'writing';
                      const domain = itemUrl ? linkDomain(itemUrl) : '';

                      return (
                        <article key={item.id} className="border-t border-neutral-200 py-5">
                          <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
                            {isWriting ? 'Writing' : 'Virtual Assistance'}
                          </p>
                          <h4 className="mt-2 text-base font-semibold leading-snug text-[#111318]">
                            {item.title}
                          </h4>
                          {item.description ? (
                            <p className="mt-1.5 text-sm leading-6 text-neutral-600">
                              {item.description}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            {itemUrl ? (
                              <a
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sm font-medium text-[#111318] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#111318]"
                              >
                                {isWriting ? `Read on ${domain} ↗` : `View ${domain} ↗`}
                              </a>
                            ) : (
                              <span />
                            )}
                            {tags.length > 0 ? (
                              <span className="text-xs text-neutral-500">{tags.join(', ')}</span>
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
              data-work-empty=""
              hidden={visibleItems.length > 0}
              className="mt-12 border-t border-neutral-200 py-12 text-center"
            >
              <p className="font-serif text-2xl text-[#111318]">
                Nothing published in this view yet.
              </p>
              <p className="mt-2 text-sm text-neutral-600">
                Try another role tab or check back soon.
              </p>
            </div>
          </div>
        </section>

        {/* EXPERIENCE */}
        <section id="experience" className="scroll-mt-24 border-b border-neutral-200 bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>Experience</SectionTitle>

            <div className="mt-10 border-b border-neutral-200">
              {experiences.map((experience) => (
                <article
                  key={experience.id}
                  className="grid gap-2 border-t border-neutral-200 py-7 md:grid-cols-[180px_1fr] md:gap-10"
                >
                  <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                    {experience.period_label}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold leading-snug text-[#111318]">
                      {experience.role_title}
                    </h3>
                    <p className="mt-1 text-sm text-neutral-500">{experience.company}</p>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-600">
                      {experience.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* EDUCATION */}
        <section id="education" className="scroll-mt-24 border-b border-neutral-200">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <SectionTitle>Education</SectionTitle>

            <div className="mt-10 border-b border-neutral-200">
              {education.map((entry) => (
                <article
                  key={entry.id}
                  className="grid gap-2 border-t border-neutral-200 py-7 md:grid-cols-[180px_1fr] md:gap-10"
                >
                  <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                    {entry.period_label.trim() || 'Qualification'}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold leading-snug text-[#111318]">
                      {entry.degree}
                    </h3>
                    <p className="mt-1 text-sm text-neutral-500">{entry.institution}</p>
                    {entry.details.trim() !== '' ? (
                      <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-600">
                        {entry.details}
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="scroll-mt-24 bg-white">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-[0.85fr_1.15fr] md:gap-20">
            <div>
              <SectionTitle>{profile.contact_heading}</SectionTitle>
              <p className="mt-4 max-w-md text-[15px] leading-7 text-neutral-600">
                {profile.contact_subtext}
              </p>

              <dl className="mt-9 border-b border-neutral-200 text-sm">
                <div className="grid grid-cols-[90px_1fr] gap-4 border-t border-neutral-200 py-3.5">
                  <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">Email</dt>
                  <dd>
                    <a className="hover:underline" href={`mailto:${email}`}>
                      {email}
                    </a>
                  </dd>
                </div>
                <div className="grid grid-cols-[90px_1fr] gap-4 border-t border-neutral-200 py-3.5">
                  <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">Phone</dt>
                  <dd>
                    <a className="hover:underline" href={phoneHref}>
                      {phone}
                    </a>
                  </dd>
                </div>
                <div className="grid grid-cols-[90px_1fr] gap-4 border-t border-neutral-200 py-3.5">
                  <dt className="text-xs uppercase tracking-[0.14em] text-neutral-500">
                    Location
                  </dt>
                  <dd>{profile.location}</dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-5 text-sm">
                {linkedin ? (
                  <a
                    className="font-medium text-[#111318] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#111318]"
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn ↗
                  </a>
                ) : null}
                {github ? (
                  <a
                    className="font-medium text-[#111318] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#111318]"
                    href={github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub ↗
                  </a>
                ) : null}
              </div>
            </div>

            <div className="md:border-l md:border-neutral-200 md:pl-12">
              <h3 className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                Send a message
              </h3>
              <div className="mt-6">
                <ContactForm initialStatus={contactStatus} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-[#FAFAFA]">
        <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
            <div>
              <a href="#home" className="font-serif text-xl leading-none tracking-tight">
                {profile.full_name}
              </a>
              <p className="mt-2 max-w-xs text-sm leading-6 text-neutral-600">{profile.roles}</p>
            </div>
            <nav
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-600"
              aria-label="Footer navigation"
            >
              <a className="hover:text-[#111318]" href="#work">
                Work
              </a>
              <a className="hover:text-[#111318]" href="#about">
                About
              </a>
              <a className="hover:text-[#111318]" href="#skills">
                Skills
              </a>
              <a className="hover:text-[#111318]" href="#services">
                Services
              </a>
              <a className="hover:text-[#111318]" href="#experience">
                Experience
              </a>
              <a className="hover:text-[#111318]" href="#contact">
                Contact
              </a>
            </nav>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-3 border-t border-neutral-200 pt-5 text-xs text-neutral-500 sm:flex-row sm:items-center">
            <span>
              © {year} {profile.full_name}. All rights reserved.
            </span>
            <a className="underline decoration-neutral-300 underline-offset-4 hover:text-[#111318]" href="/admin">
              Admin
            </a>
          </div>
        </div>
      </footer>

      {/* Lightbox for graphic design samples */}
      <div
        data-lightbox-modal=""
        hidden
        className="fixed inset-0 z-[100] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
      >
        <button
          type="button"
          data-lightbox-close=""
          className="absolute inset-0 cursor-default"
          aria-label="Close image viewer"
          tabIndex={-1}
        />
        <figure className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col items-center gap-3">
          <button
            type="button"
            data-lightbox-close=""
            className="lightbox__close absolute -top-11 right-0 z-20 inline-flex h-9 w-9 items-center justify-center border border-white/30 bg-black/60 text-lg leading-none text-white transition-colors hover:bg-black"
            aria-label="Close image viewer"
          >
            ×
          </button>
          <img
            alt=""
            data-lightbox-img=""
            className="max-h-[76vh] w-auto max-w-full bg-white object-contain"
          />
          <figcaption className="text-center text-white">
            <strong data-lightbox-caption="" className="block font-serif text-lg font-normal" />
            <span data-lightbox-text="" className="mt-1 block max-w-2xl text-sm text-neutral-300" />
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
