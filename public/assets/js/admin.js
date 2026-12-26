(() => {
    'use strict';

    const doc = document;

    /* Mobile sidebar */
    const sidebar = doc.getElementById('admin-sidebar');
    const toggle = doc.querySelector('[data-sidebar-toggle]');
    const overlay = doc.querySelector('.admin-sidebar-overlay');
    const closeEls = doc.querySelectorAll('[data-sidebar-close]');

    const setOpen = (open) => {
        if (!sidebar || !toggle) return;
        sidebar.classList.toggle('is-open', open);
        if (overlay) overlay.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    if (sidebar && toggle) {
        toggle.addEventListener('click', () => {
            setOpen(!sidebar.classList.contains('is-open'));
        });
    }

    closeEls.forEach((el) => {
        el.addEventListener('click', () => setOpen(false));
    });

    doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 960) setOpen(false);
    });

    /* Destructive action confirmation */
    doc.querySelectorAll('button[data-confirm]').forEach((button) => {
        button.addEventListener('click', (event) => {
            const message = button.getAttribute('data-confirm') || 'Are you sure?';
            if (!window.confirm(message)) {
                event.preventDefault();
                event.stopPropagation();
            }
        });
    });
})();
