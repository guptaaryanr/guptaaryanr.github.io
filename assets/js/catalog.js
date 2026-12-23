// Progressive enhancement: the catalogue remains readable without scripts.
(() => {
    const tools = document.querySelector('.catalog-tools');
    if (!tools) return;
    const query = tools.querySelector('input');
    const result = tools.querySelector('.catalog-result');
    const empty = document.querySelector('.catalog-empty');
    const cards = [...document.querySelectorAll('.catalog-card')];
    const groups = [...document.querySelectorAll('.content-section')];
    const railLinks = [...document.querySelectorAll('.section-rail a')];
    const normalise = value => value.normalize('NFKD').toLocaleLowerCase().replace(/\s+/g, ' ');
    const entries = cards.map(card => ({
        card, text: normalise(card.textContent), detail: card.querySelector('.catalog-detail')
    }));
    const unit = document.querySelector('#featured-work') ? 'projects' : 'records';
    function filter() {
        const terms = normalise(query.value.trim()).split(' ').filter(Boolean);
        let visible = 0;
        entries.forEach(({ card, text }) => {
            card.hidden = !terms.every(term => text.includes(term));
            if (!card.hidden) visible++;
        });
        groups.forEach(group => {
            const scoped = [...group.querySelectorAll('.catalog-card')];
            group.hidden = scoped.length > 0 && scoped.every(card => card.hidden);
            // Suppress the secondary heading when its only result is hidden.
            group.querySelectorAll('.portfolio-group-title').forEach(heading => {
                const list = heading.nextElementSibling;
                heading.hidden = [...list.querySelectorAll('.catalog-card')].every(card => card.hidden);
            });
        });
        railLinks.forEach(link => {
            const group = document.getElementById(link.hash.slice(1));
            link.parentElement.hidden = Boolean(group?.hidden);
        });
        empty.hidden = visible !== 0;
        result.textContent = terms.length ? `${visible} of ${cards.length} ${unit}` : `${cards.length} ${unit}`;
    }
    // A link targets a stable HTML anchor, not a visitor's search state.
    for (const {card, detail} of entries) {
        const anchor = card.id || card.querySelector('h3[id]')?.id;
        const body = detail?.querySelector('.catalog-detail-body');
        if (!anchor || !body) continue;
        const row = document.createElement('div');
        row.className = 'catalog-share';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'catalog-copy';
        button.textContent = 'Copy link';
        button.setAttribute('aria-label', 'Copy link to ' + card.querySelector('h3').textContent);
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        const fallback = document.createElement('input');
        fallback.readOnly = true;
        fallback.hidden = true;
        fallback.setAttribute('aria-label', 'Shareable link');
        row.append(button, status, fallback);
        body.append(row);
        let timer;
        button.addEventListener('click', async () => {
            const url = new URL(location.pathname, location.origin);
            url.searchParams.set('mode', 'read');
            url.hash = anchor;
            clearTimeout(timer);
            fallback.hidden = true;
            try {
                await navigator.clipboard.writeText(url.href);
                status.textContent = 'Link copied';
                timer = setTimeout(() => { status.textContent = ''; }, 2500);
            } catch (_) {
                fallback.value = url.href;
                fallback.hidden = false;
                fallback.select();
                status.textContent = 'Select and copy this link.';
            }
        });
    }
    query.setAttribute('aria-keyshortcuts', 'Alt+Shift+F');
    query.title = 'Find (Alt+Shift+F)';
    tools.hidden = false;
    query.addEventListener('input', filter);
    tools.querySelector('[data-catalog-expand]').addEventListener('click', () => {
        entries.forEach(({ card, detail }) => { if (!card.hidden && detail) detail.open = true; });
    });
    tools.querySelector('[data-catalog-collapse]').addEventListener('click', () => {
        entries.forEach(({ detail }) => {
            if (!detail) return;
            detail.open = false;
            detail.querySelectorAll('details').forEach(nested => { nested.open = false; });
        });
    });
    function revealFragment(scroll = false) {
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
        catch (_) { return; }
        if (!target) return;
        if (target.closest('[hidden]')) { query.value = ''; filter(); }
        const card = target.closest('.catalog-card');
        if (card) {
            const detail = card.querySelector('.catalog-detail');
            if (detail) detail.open = true;
            for (let node = target.parentElement; node && node !== card; node = node.parentElement) {
                if (node.tagName === 'DETAILS') node.open = true;
            }
        }
        if (scroll) requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
    filter();
    revealFragment();
    const params = new URLSearchParams(location.search);
    if (params.get('find') === '1') {
        query.focus();
        params.delete('find');
        history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
    }
    window.addEventListener('hashchange', () => revealFragment(true));
})();
