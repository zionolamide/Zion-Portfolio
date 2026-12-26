(() => {
    'use strict';

    const doc = document;
    const root = doc.documentElement;
    root.classList.add('js');

    const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* ----------------------------------------------------------------------
     * Header shadow
     * -------------------------------------------------------------------- */
    const header = doc.querySelector('[data-site-header]');
    const updateHeader = () => {
        if (header) {
            header.classList.toggle('is-scrolled', window.scrollY > 8);
        }
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    /* ----------------------------------------------------------------------
     * Mobile navigation
     * -------------------------------------------------------------------- */
    const navToggle = doc.querySelector('[data-nav-toggle]');
    const siteNav = doc.getElementById('site-nav');

    const setNavOpen = (open) => {
        if (!navToggle || !siteNav) return;
        siteNav.classList.toggle('is-open', open);
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    };

    if (navToggle && siteNav) {
        navToggle.addEventListener('click', () => {
            setNavOpen(!siteNav.classList.contains('is-open'));
        });

        siteNav.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setNavOpen(false));
        });

        doc.addEventListener('click', (event) => {
            if (!siteNav.classList.contains('is-open')) return;
            if (siteNav.contains(event.target) || navToggle.contains(event.target)) return;
            setNavOpen(false);
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 920) setNavOpen(false);
        });
    }

    /* ----------------------------------------------------------------------
     * Scroll reveal
     * -------------------------------------------------------------------- */
    const revealEls = Array.from(doc.querySelectorAll('.reveal'));
    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

        revealEls.forEach((el) => observer.observe(el));
    }

    /* ----------------------------------------------------------------------
     * Hover-preview scroll: compute how far each preview image can scroll
     * -------------------------------------------------------------------- */
    const previewImages = Array.from(doc.querySelectorAll('.preview-scroll'));

    function sizePreview(img) {
        const viewport = img.closest('.browser__viewport');
        if (!viewport || !img.naturalWidth) return;

        const imageHeight = img.clientHeight;
        const viewportHeight = viewport.clientHeight;

        if (viewportHeight > 0 && imageHeight > viewportHeight + 8) {
            img.style.setProperty('--scroll-y', '-' + Math.round(imageHeight - viewportHeight) + 'px');
        } else {
            img.style.setProperty('--scroll-y', '0px');
        }
    }

    previewImages.forEach((img) => {
        if (img.complete && img.naturalWidth) {
            sizePreview(img);
        }
        img.addEventListener('load', () => sizePreview(img));
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => previewImages.forEach(sizePreview), 150);
    });

    /* ----------------------------------------------------------------------
     * Portfolio filter tabs + hash / query routes
     * Supported hashes: #all, #web, #graphics, #video-social, #va-writing
     * Supported query:  ?filter=web  or  ?role=web
     * -------------------------------------------------------------------- */
    const FILTERS = ['all', 'web', 'graphics', 'video-social', 'va-writing'];
    const filterTabs = Array.from(doc.querySelectorAll('.filter-tab'));
    const workGroups = Array.from(doc.querySelectorAll('.work-group'));
    const workSection = doc.getElementById('work');
    const emptyBox = doc.querySelector('[data-work-empty]');

    function scrollToWork() {
        if (!workSection) return;
        window.setTimeout(() => {
            workSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }, 60);
    }

    function applyFilter(rawFilter, options) {
        const settings = Object.assign({ scroll: false, updateHash: false }, options || {});
        const filter = FILTERS.indexOf(rawFilter) !== -1 ? rawFilter : 'all';

        filterTabs.forEach((tab) => {
            const active = tab.dataset.filter === filter;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        let shownGroups = 0;
        workGroups.forEach((group) => {
            const show = filter === 'all' || group.dataset.group === filter;
            group.hidden = !show;
            if (show) shownGroups++;
        });

        if (emptyBox) {
            emptyBox.hidden = shownGroups > 0;
        }

        if (settings.updateHash) {
            const nextUrl = window.location.pathname + window.location.search + '#' + filter;
            window.history.replaceState(null, '', nextUrl);
        }

        // Newly revealed previews may need their scroll distance calculated.
        window.requestAnimationFrame(() => previewImages.forEach(sizePreview));

        if (settings.scroll) {
            scrollToWork();
        }
    }

    filterTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            applyFilter(tab.dataset.filter || 'all', { updateHash: true });
        });
    });

    doc.querySelectorAll('a[data-role-link]').forEach((link) => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            applyFilter(link.dataset.roleLink || 'all', { scroll: true, updateHash: true });
            setNavOpen(false);
        });
    });

    // Initial route resolution
    const params = new URLSearchParams(window.location.search);
    const queryFilter = params.get('filter') || params.get('role') || '';
    let hashFilter = '';
    try {
        hashFilter = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    } catch (error) {
        hashFilter = '';
    }

    let initialFilter = 'all';
    let hasExplicitRoute = false;
    if (FILTERS.indexOf(hashFilter) !== -1) {
        initialFilter = hashFilter;
        hasExplicitRoute = true;
    } else if (FILTERS.indexOf(queryFilter) !== -1) {
        initialFilter = queryFilter;
        hasExplicitRoute = true;
    }

    applyFilter(initialFilter, { updateHash: false });
    if (hasExplicitRoute) {
        scrollToWork();
    }

    // Back/forward or manual hash edits (ignore non-filter hashes like #work / #about)
    window.addEventListener('hashchange', () => {
        let hash = '';
        try {
            hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
        } catch (error) {
            hash = '';
        }
        if (FILTERS.indexOf(hash) !== -1) {
            applyFilter(hash, { scroll: true, updateHash: false });
        }
    });

    /* ----------------------------------------------------------------------
     * Lightbox for graphic design samples
     * -------------------------------------------------------------------- */
    const lightbox = doc.querySelector('[data-lightbox-modal]');
    if (lightbox) {
        const lightboxImg = lightbox.querySelector('[data-lightbox-img]');
        const lightboxCaption = lightbox.querySelector('[data-lightbox-caption]');
        const lightboxText = lightbox.querySelector('[data-lightbox-text]');
        const closeButton = lightbox.querySelector('.lightbox__close');
        let lastTrigger = null;

        const closeLightbox = () => {
            if (lightbox.hidden) return;
            lightbox.hidden = true;
            doc.body.style.overflow = '';
            if (lastTrigger && typeof lastTrigger.focus === 'function') {
                lastTrigger.focus();
            }
            lastTrigger = null;
        };

        const openLightbox = (trigger) => {
            const src = trigger.getAttribute('data-lightbox-src') || '';
            if (!src) return;
            const title = trigger.getAttribute('data-lightbox-title') || 'Project image';
            const description = trigger.getAttribute('data-lightbox-desc') || '';

            if (lightboxImg) {
                lightboxImg.src = src;
                lightboxImg.alt = title;
            }
            if (lightboxCaption) lightboxCaption.textContent = title;
            if (lightboxText) lightboxText.textContent = description;

            lightbox.hidden = false;
            doc.body.style.overflow = 'hidden';
            lastTrigger = trigger;
            if (closeButton) closeButton.focus();
        };

        doc.querySelectorAll('[data-lightbox]').forEach((trigger) => {
            trigger.addEventListener('click', () => openLightbox(trigger));
        });

        lightbox.querySelectorAll('[data-lightbox-close]').forEach((el) => {
            el.addEventListener('click', closeLightbox);
        });

        doc.addEventListener('keydown', (event) => {
            if (lightbox.hidden) return;

            if (event.key === 'Escape') {
                event.preventDefault();
                closeLightbox();
                return;
            }

            if (event.key === 'Tab') {
                event.preventDefault();
                if (closeButton) closeButton.focus();
            }
        });
    }

    // Escape closes mobile nav
    doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            setNavOpen(false);
        }
    });
})();
