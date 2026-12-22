// Shared navigation and home-mode handling.
(() => {
    const root = document.documentElement;
    const themeKey = 'aryan-site-theme';
    const themeButton = document.createElement('button');
    themeButton.type = 'button';
    themeButton.className = 'theme-toggle';
    themeButton.setAttribute('aria-label', 'Dark mode');
    const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
    const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 14.2A9 9 0 0 1 9.8 3.1 9 9 0 1 0 20.9 14.2Z"/></svg>';
    function setTheme(value, persist = false) {
        const dark = value === 'dark';
        root.dataset.theme = dark ? 'dark' : 'light';
        themeButton.setAttribute('aria-pressed', String(dark));
        themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
        themeButton.innerHTML = dark ? sun : moon;
        if (persist) { try { localStorage.setItem(themeKey, root.dataset.theme); } catch (_) {} }
        window.dispatchEvent(new Event('site-theme-change'));
    }
    let storedTheme = root.dataset.theme;
    try { storedTheme = localStorage.getItem(themeKey) || storedTheme; } catch (_) {}
    setTheme(storedTheme);
    const modeSwitch = document.querySelector('.site-header .mode-switch');
    if (modeSwitch) modeSwitch.after(themeButton);
    themeButton.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
    window.addEventListener('storage', event => { if (event.key === themeKey) setTheme(event.newValue); });

    document.querySelectorAll('#year').forEach(el => {
        el.textContent = new Date().getFullYear();
    });

    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('primary-nav');
    function closeMenu() {
        if (!toggle) return;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
        document.body.removeAttribute('data-nav-open');
    }
    if (toggle && nav) {
        toggle.addEventListener('click', () => {
            const shouldOpen = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(shouldOpen));
            toggle.setAttribute('aria-label', shouldOpen ? 'Close menu' : 'Open menu');
            if (shouldOpen) document.body.setAttribute('data-nav-open', 'true');
            else document.body.removeAttribute('data-nav-open');
        });
        nav.addEventListener('click', event => {
            if (event.target.closest('a')) closeMenu();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeMenu();
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 860) closeMenu();
        });
    }

    // Measure the actual sticky header, including wrapping at small widths.
    const header = document.querySelector('.site-header');
    if (header) {
        const updateHeaderOffset = () => {
            document.documentElement.style.setProperty(
                '--site-header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`
            );
        };
        updateHeaderOffset();
        window.addEventListener('resize', updateHeaderOffset, { passive: true });
        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(updateHeaderOffset);
            observer.observe(header);
        }
        window.addEventListener('site-mode-change', updateHeaderOffset);

        // A direct fragment URL can be positioned before deferred JS runs.
        // Align it once after initial layout using the measured offset.
        const initialHash = window.location.hash;
        if (initialHash) {
            requestAnimationFrame(() => {
                if (window.location.hash !== initialHash) return;
                let target;
                try {
                    target = document.getElementById(decodeURIComponent(initialHash.slice(1)));
                } catch (_) { return; }
                if (!target || target.closest('[hidden]')) return;
                updateHeaderOffset();
                target.scrollIntoView({ block: 'start', behavior: 'instant' });
            });
        }
    }

    if (document.body.dataset.page !== 'home') return;

    const revealTrailNotes = () => {
        if (window.location.hash === '#unpublished-trail') {
            const notes = document.getElementById('unpublished-trail');
            if (notes) notes.open = true;
        }
    };
    revealTrailNotes();
    window.addEventListener('hashchange', revealTrailNotes);

    const explore = document.querySelectorAll('.explore-layer');
    const read = document.querySelectorAll('.read-layer');
    const exploreNav = document.querySelector('.explore-nav');
    const readNav = document.querySelector('.read-nav');
    const exploreSkip = document.querySelector('.explore-skip');
    const readSkip = document.querySelector('.read-skip');
    const choices = document.querySelectorAll('[data-mode-choice]');
    const params = new URLSearchParams(window.location.search);
    const explicit = params.get('mode');
    let stored = null;
    try { stored = localStorage.getItem('aryan-site-mode'); } catch (_) { /* Storage optional. */ }
    // A deep link must reveal its target even when the visitor has another mode saved.
    let fragmentMode = null;
    try {
        const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
        if (target?.closest('.explore-layer')) fragmentMode = 'explore';
        if (target?.closest('.read-layer')) fragmentMode = 'read';
    } catch (_) { /* Ignore malformed fragments. */ }
    const initialMode = explicit === 'explore' || explicit === 'read'
        ? explicit
        : (fragmentMode || (stored === 'explore' || stored === 'read' ? stored : 'read'));

    function setMode(next, { persist = true, fromUser = false } = {}) {
        const mode = next === 'read' ? 'read' : 'explore';
        const active = document.activeElement;
        const focusWillDisappear = fromUser && active instanceof Element &&
            Boolean(active.closest(mode === 'read' ? '.explore-layer' : '.read-layer'));

        document.body.dataset.siteMode = mode;
        explore.forEach(el => { el.hidden = mode !== 'explore'; });
        read.forEach(el => { el.hidden = mode !== 'read'; });
        if (exploreNav) exploreNav.hidden = mode !== 'explore';
        if (readNav) readNav.hidden = mode !== 'read';
        if (exploreSkip) exploreSkip.hidden = mode !== 'explore';
        if (readSkip) readSkip.hidden = mode !== 'read';
        choices.forEach(choice => {
            if (choice.tagName === 'BUTTON') {
                choice.setAttribute('aria-pressed', String(choice.dataset.modeChoice === mode));
            }
        });
        closeMenu();
        if (persist) {
            try { localStorage.setItem('aryan-site-mode', mode); } catch (_) { /* Storage optional. */ }
        }
        const url = new URL(window.location.href);
        url.searchParams.set('mode', mode);

        // Do not retain an anchor into a hidden site mode.
        if (url.hash) {
            let target = null;
            try {
                target = document.getElementById(
                    decodeURIComponent(url.hash.slice(1))
                );
            } catch (_) {
                // Malformed fragments are discarded.
            }

            if (!target || target.closest('[hidden]')) {
                url.hash = '';
            }
        }

        history.replaceState(null, '', url.pathname + url.search + url.hash);
        window.dispatchEvent(new CustomEvent('site-mode-change', { detail: { mode } }));

        if (focusWillDisappear) {
            const main = document.getElementById(mode === 'read' ? 'read-content' : 'explore-content');
            requestAnimationFrame(() => main?.focus({ preventScroll: true }));
        }
    }

    choices.forEach(choice => {
        if (choice.tagName !== 'BUTTON') return;
        choice.addEventListener('click', () => {
            setMode(choice.dataset.modeChoice, { fromUser: true });
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        });
    });

    setMode(initialMode, { persist: Boolean(explicit) || (Boolean(stored) && !fragmentMode) });
})();
