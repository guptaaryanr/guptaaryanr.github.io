// /assets/js/explore.js
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Topographic field. The cursor behaves like a very weak local force.
    const terrain = document.getElementById('terrain-canvas');
    const hero = document.getElementById('field-study');
    let pointer = { x: 0.68, y: 0.42, active: false };
    if (terrain && hero) {
        const ctx = terrain.getContext('2d');
        let w = 0, h = 0, dpr = 1;
        const contours = [
            { cx: .18, cy: .30, rx: .24, ry: .18, phase: .7 },
            { cx: .82, cy: .22, rx: .28, ry: .19, phase: 1.8 },
            { cx: .68, cy: .73, rx: .36, ry: .26, phase: 2.7 },
            { cx: .14, cy: .78, rx: .23, ry: .20, phase: 4.1 }
        ];
        function resizeTerrain() {
            const rect = hero.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = rect.width; h = rect.height;
            terrain.width = Math.max(1, Math.floor(w * dpr));
            terrain.height = Math.max(1, Math.floor(h * dpr));
            terrain.style.width = w + 'px'; terrain.style.height = h + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawTerrain();
        }
        function drawLoop(c, level) {
            const steps = 110, scale = 1 + level * .12;
            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
                const a = i / steps * Math.PI * 2;
                const wobble = 1 + .045 * Math.sin(a * 3 + c.phase) + .025 * Math.sin(a * 7 - c.phase * 1.7);
                let x = (c.cx + Math.cos(a) * c.rx * scale * wobble) * w;
                let y = (c.cy + Math.sin(a) * c.ry * scale * wobble) * h;
                if (pointer.active && !reduceMotion) {
                    const px = pointer.x * w, py = pointer.y * h;
                    const dx = x - px, dy = y - py, dist = Math.max(30, Math.hypot(dx, dy));
                    const push = Math.max(0, 82 - dist) * .055;
                    x += dx / dist * push; y += dy / dist * push;
                }
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        // A fixed, quiet starfield: no twinkling, timers or random changes on pointer movement.
        let seed = 271828;
        const sample = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const stars = Array.from({ length: 92 }, () => ({
            x: sample(), y: sample(), radius: .35 + .7 * sample(), opacity: .14 + .34 * sample()
        }));
        function drawTerrain() {
            ctx.clearRect(0, 0, w, h);
            if (document.documentElement.dataset.theme === 'dark') {
                for (const star of stars) {
                    ctx.beginPath();
                    ctx.fillStyle = `rgba(218,229,235,${star.opacity})`;
                    ctx.arc(star.x * w, star.y * h, star.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.lineWidth = 1;
            ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--theme-terrain').trim() || 'rgba(38,48,56,.105)';
            contours.forEach(c => { for (let i = 0; i < 8; i++) drawLoop(c, i); });
        }
        hero.addEventListener('pointermove', e => {
            const r = hero.getBoundingClientRect();
            pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, active: true };
            drawTerrain();
        });
        hero.addEventListener('pointerleave', () => { pointer.active = false; drawTerrain(); });
        window.addEventListener('resize', resizeTerrain);
        window.addEventListener('site-theme-change', drawTerrain);
        window.addEventListener('site-mode-change', event => { if (event.detail?.mode === 'explore') requestAnimationFrame(resizeTerrain); });
        resizeTerrain();
    }

    // Damped compass needle that points toward the pointer.
    const needle = document.getElementById('compass-needle');
    const compass = document.querySelector('.field-compass');

    if (needle && compass && !reduceMotion) {
        let target = 0;
        let angle = 0;
        let velocity = 0;
        let raf = null;

        function visible() {
            const r = compass.getBoundingClientRect();

            return r.width > 0 &&
                r.height > 0 &&
                r.bottom > 0 &&
                r.top < window.innerHeight &&
                r.right > 0 &&
                r.left < window.innerWidth;
        }

        function active() {
            return !document.hidden &&
                document.body.dataset.siteMode === 'explore' &&
                visible();
        }

        function angularDelta() {
            return ((target - angle + 180) % 360 + 360) % 360 - 180;
        }

        function stop() {
            if (raf !== null) cancelAnimationFrame(raf);
            raf = null;
            velocity = 0;
        }

        function tick() {
            raf = null;

            if (!active()) {
                stop();
                return;
            }

            const delta = angularDelta();

            if (Math.abs(delta) < 0.1 && Math.abs(velocity) < 0.1) {
                angle += delta;
                velocity = 0;
                needle.style.transform = `rotate(${angle}deg)`;
                return;
            }

            velocity += delta * 0.025;
            velocity *= 0.84;
            angle += velocity;

            needle.style.transform = `rotate(${angle}deg)`;
            raf = requestAnimationFrame(tick);
        }

        function resume() {
            if (!active()) {
                stop();
                return;
            }

            if (
                raf === null &&
                (Math.abs(angularDelta()) >= 0.1 ||
                 Math.abs(velocity) >= 0.1)
            ) {
                raf = requestAnimationFrame(tick);
            }
        }

        window.addEventListener('pointermove', event => {
            if (!active()) return;

            const r = compass.getBoundingClientRect();

            target = Math.atan2(
                event.clientY - (r.top + r.height / 2),
                event.clientX - (r.left + r.width / 2)
            ) * 180 / Math.PI + 90;

            resume();
        }, { passive: true });

        document.addEventListener('visibilitychange', resume);
        window.addEventListener('site-mode-change', resume);
        window.addEventListener('scroll', resume, { passive: true });
        window.addEventListener('resize', resume);

        if ('IntersectionObserver' in window) {
            const compassObserver = new IntersectionObserver(resume);
            compassObserver.observe(compass);
        }

        resume();
    }

    // A little paper movement, not a 3D scene.
    document.querySelectorAll('[data-tilt]').forEach(card => {
        if (reduceMotion) return;
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            card.style.transform = `rotateX(${(-y * 2.4).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg) rotate(-1.2deg)`;
        });
        card.addEventListener('pointerleave', () => { card.style.transform = 'rotate(-1.2deg)'; });
    });

    // Draw the route as the reader moves through it and update the current waypoint.
    const trailWorld = document.querySelector('.trail-world');
    const trailProgress = document.getElementById('trail-route-progress');
    const trailCurrent = document.getElementById('trail-current');
    const trailStages = [...document.querySelectorAll('[data-trail-stage]')];
    if (trailWorld && trailProgress) {
        let routeLength = 0, ticking = false;
        function prepareRoute() {
            routeLength = trailProgress.getTotalLength();
            trailProgress.style.strokeDasharray = String(routeLength);
            trailProgress.style.strokeDashoffset = String(routeLength);
            updateRoute();
        }
        function updateRoute() {
            ticking = false;
            const rect = trailWorld.getBoundingClientRect();
            const viewport = window.innerHeight;
            const travelled = Math.min(Math.max(viewport * .48 - rect.top, 0), rect.height);
            const progress = rect.height > 0 ? travelled / rect.height : 0;
            trailProgress.style.strokeDashoffset = String(routeLength * (1 - progress));
        }
        function requestRouteUpdate() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(updateRoute);
        }
        window.addEventListener('scroll', requestRouteUpdate, { passive: true });
        window.addEventListener('resize', () => { prepareRoute(); });
        window.addEventListener('site-mode-change', event => { if (event.detail?.mode === 'explore') requestAnimationFrame(prepareRoute); });
        requestAnimationFrame(prepareRoute);
    }

    if (trailStages.length) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                entry.target.classList.toggle('is-active', entry.isIntersecting);
            });
            const visible = trailStages
                .map(stage => ({ stage, rect: stage.getBoundingClientRect() }))
                .filter(item => item.rect.bottom > window.innerHeight * .28 && item.rect.top < window.innerHeight * .68)
                .sort((a, b) => Math.abs(a.rect.top - window.innerHeight * .42) - Math.abs(b.rect.top - window.innerHeight * .42))[0];
            if (visible && trailCurrent) trailCurrent.textContent = visible.stage.dataset.trailLabel || '';
        }, { threshold: [0, .15, .35, .6] });
        trailStages.forEach(stage => observer.observe(stage));
    }


})();
