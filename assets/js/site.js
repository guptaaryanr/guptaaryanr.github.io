// Shared navigation and home-mode handling.
(() => {
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let themeTimer;
    const shortcut = 'Alt+Shift+';
    const themeTransition = () => {
        if (motion.matches || document.hidden) return;
        root.classList.add('theme-transition');
        clearTimeout(themeTimer);
        themeTimer = setTimeout(() => root.classList.remove('theme-transition'), 900);
    };
    motion.addEventListener('change', () => { if (motion.matches) root.classList.remove('theme-transition'); });
    const themeKey = 'aryan-site-theme';
    const themeButton = document.createElement('button');
    themeButton.type = 'button';
    themeButton.className = 'theme-toggle';
    themeButton.setAttribute('aria-label', 'Dark mode');
    themeButton.setAttribute('aria-keyshortcuts', shortcut + 'T');
    const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
    const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 14.2A9 9 0 0 1 9.8 3.1 9 9 0 1 0 20.9 14.2Z"/></svg>';
    function setTheme(value, persist = false) {
        const dark = value === 'dark';
        const next = dark ? 'dark' : 'light';
        if (persist && next !== root.dataset.theme) {
            themeTransition();
            window.dispatchEvent(new CustomEvent('site-theme-before-change', {detail: {theme: next}}));
        }
        root.dataset.theme = next;
        themeButton.setAttribute('aria-pressed', String(dark));
        themeButton.title = dark ? 'Switch to light mode (Alt+Shift+T)' : 'Switch to dark mode (Alt+Shift+T)';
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
    function closeMenu({ restoreFocus = false } = {}) {
        if (!toggle) return;
        const returnToToggle = restoreFocus && nav?.contains(document.activeElement);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
        document.body.removeAttribute('data-nav-open');
        if (returnToToggle) toggle.focus();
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
            if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') closeMenu({restoreFocus: true});
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 860) closeMenu();
        });
        document.addEventListener('pointerdown', event => {
            if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(event.target) && !toggle.contains(event.target)) closeMenu({restoreFocus: true});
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

    const home = document.body.dataset.page === 'home';
    document.querySelectorAll('.mode-switch [data-mode-choice], .mode-switch a').forEach(el => {
        const key = (el.dataset.modeChoice === 'explore' || el.textContent.trim() === 'Explore') ? 'E' : 'R';
        el.setAttribute('aria-keyshortcuts', shortcut + key);
        el.title = `${el.textContent.trim()} (${shortcut}${key})`;
    });
    document.addEventListener('keydown', event => {
        if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented) return;
        if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable],dialog[open]')) return;
        const key = event.code;
        if (key === 'KeyT') { event.preventDefault(); themeButton.click(); }
        else if (key === 'KeyE' || key === 'KeyR') {
            const mode = key === 'KeyE' ? 'explore' : 'read';
            if (home) { event.preventDefault(); document.querySelector(`.mode-switch button[data-mode-choice="${mode}"]`)?.click(); }
            else if (mode === 'explore') { event.preventDefault(); location.href = new URL('/index.html?mode=explore', location.href).href; }
        } else if (key === 'KeyF') {
            event.preventDefault();
            const search = document.querySelector('#catalog-query');
            if (search) search.focus();
            else location.href = new URL('/research.html?mode=read&find=1', location.href).href;
        }
    });
    if (!home) return;

    const revealTrailNotes = () => {
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { return; }
        for (let node = target; node; node = node.parentElement) {
            if (node.tagName === 'DETAILS') node.open = true;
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
    const initialMode = fragmentMode || (explicit === 'explore' || explicit === 'read'
        ? explicit
        : (stored === 'explore' || stored === 'read' ? stored : 'read'));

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

    setMode(initialMode, { persist: !fragmentMode && (Boolean(explicit) || Boolean(stored)) });
    window.addEventListener('hashchange', () => {
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { return; }
        const mode = target?.closest('.explore-layer') ? 'explore' : target?.closest('.read-layer') ? 'read' : null;
        if (mode && mode !== document.body.dataset.siteMode) {
            setMode(mode, {persist: false});
            requestAnimationFrame(() => target.scrollIntoView({block: 'start', behavior: 'instant'}));
        }
    });
})();
