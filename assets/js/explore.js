// /assets/js/explore.js
(function () {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduceMotion = motion.matches;
    motion.addEventListener('change', event => { reduceMotion = event.matches; });

    // A small, deterministic landscape. Cache the scenery; only the subtle
    // ground contours respond to the pointer.
    const terrain = document.getElementById('terrain-canvas');
    const hero = document.getElementById('field-study');
    const trailWorld = document.querySelector('.trail-world');
    const dark = () => document.documentElement.dataset.theme === 'dark';
    function random(seed) {
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }

    // Irregular, layered boughs rather than a repeated triangle icon.
    function pine(ctx, x, y, height, breadth, colour, seed) {
        const rnd = random(seed);
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x, y - height);
        for (let i = 1; i <= 9; i++) {
            const t = i / 10;
            const width = breadth * (.1 + t * .9) * (.75 + rnd() * .28);
            ctx.lineTo(x + width * .43, y - height * (1 - t) - height * .023);
            ctx.lineTo(x + width, y - height * (1 - t) + height * .035);
            ctx.lineTo(x + width * .38, y - height * (1 - t) + height * .015);
        }
        ctx.lineTo(x + breadth * .17, y - height * .045);
        ctx.lineTo(x + breadth * .12, y);
        ctx.lineTo(x - breadth * .12, y);
        ctx.lineTo(x - breadth * .17, y - height * .045);
        for (let i = 9; i >= 1; i--) {
            const t = i / 10;
            const width = breadth * (.1 + t * .9) * (.78 + rnd() * .3);
            ctx.lineTo(x - width * .38, y - height * (1 - t) + height * .018);
            ctx.lineTo(x - width, y - height * (1 - t) + height * .036);
            ctx.lineTo(x - width * .42, y - height * (1 - t) - height * .025);
        }
        ctx.closePath();
        ctx.fill();
    }

    // Repeating transparent edge scenery keeps the long trail lightweight.
    // No giant canvas proportional to the full document height.
    function paintTrailEdges() {
        if (!trailWorld) return;
        const night = dark();
        for (const [side, seed] of [['left', 729], ['right', 1831]]) {
            const tile = document.createElement('canvas');
            tile.width = 184; tile.height = 1160;
            const c = tile.getContext('2d'), rnd = random(seed);
            if (side === 'right') { c.translate(tile.width, 0); c.scale(-1, 1); }
            // The canopies hug the outside edge and recede before the text.
            for (let i = 0; i < 8; i++) {
                const y = 115 + i * 137 + rnd() * 35;
                const height = 62 + rnd() * 78;
                pine(c, 43 + rnd() * 38, y, height, height * .22,
                    night ? 'rgba(64,112,114,.46)' : 'rgba(92,139,101,.43)', seed + i * 41);
                pine(c, 8 + rnd() * 40, y + 32, height * 1.24, height * .27,
                    night ? 'rgba(7,26,29,.92)' : 'rgba(42,102,70,.65)', seed + i * 47);
            }
            trailWorld.style.setProperty('--trail-' + side, 'url("' + tile.toDataURL('image/png') + '")');
        }
    }
    paintTrailEdges();
    window.addEventListener('site-theme-change', paintTrailEdges);

    if (terrain && hero) {
        const ctx = terrain.getContext('2d');
        const scenery = document.createElement('canvas');
        const sc = scenery.getContext('2d');
        let w = 0, h = 0, dpr = 1;
        let pointer = { x: .68, y: .42, active: false };
        let cachedTheme = null;
        const skyControl = document.querySelector('.sky-observation');
        const skyButton = document.getElementById('sky-constellations');
        const skyLegend = document.getElementById('constellation-legend');
        let showConstellations = false;
        // Recognisable schematic patterns, not an ephemeris or a sky map.
        const constellations = [
            {name:'Cassiopeia', x:.15, points:[[0,.18],[.25,.74],[.50,.32],[.75,.81],[1,.16]], lines:[[0,1],[1,2],[2,3],[3,4]]},
            {name:'Orion', x:.45, points:[[.18,.05],[.80,.12],[.35,.43],[.50,.48],[.65,.53],[.16,.94],[.87,.88]], lines:[[0,1],[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[5,6]]},
            {name:'Big Dipper', x:.74, points:[[0,.13],[.19,.28],[.38,.42],[.58,.45],[.94,.44],[.88,.83],[.62,.78]], lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]}
        ];
        function patternPosition(pattern) {
            const span = Math.min(100, w * .21), rise = Math.min(47, Math.max(25,h*.075));
            return pattern.points.map(([x,y]) => [(pattern.x * w) - span/2 + span*x, 10 + rise*y]);
        }
        function drawConstellations(ctx, labels) {
            for (const pattern of constellations) {
                const pts=patternPosition(pattern);
                const centre=pattern.x*w;
                const nearby=pointer.active && Math.abs(pointer.x*w-centre)<Math.min(63,w*.135) && pointer.y*h<83;
                if (labels || nearby) {
                    ctx.strokeStyle='rgba(189,220,255,.8)'; ctx.lineWidth=.9; ctx.beginPath();
                    for (const [a,b] of pattern.lines) { ctx.moveTo(...pts[a]);ctx.lineTo(...pts[b]); }
                    ctx.stroke();
                    ctx.font='600 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff3d5';
                    ctx.fillText(pattern.name,centre,Math.max(...pts.map(p=>p[1]))+14);
                }
                for(const [x,y] of pts) star(ctx,x,y,1.5,.98,'242,249,255',false);
            }
        }
        function drawWildlife(c) {
            // Tiny silhouettes at the wooded edges, never over the portfolio text.
            c.save();
            if (dark()) {
                const x=w*.955,y=h*.84,scale=Math.min(1.2,Math.max(.75,w/820));
                c.translate(x,y); c.scale(scale,scale);
                c.strokeStyle='#081a21';c.lineWidth=2;c.beginPath();c.moveTo(-15,9);c.lineTo(14,9);c.stroke();
                c.fillStyle='#10252a';c.beginPath();c.ellipse(0,0,5.3,8.5,0,0,Math.PI*2);c.fill();
                c.beginPath();c.moveTo(-6,-4);c.lineTo(-5,-11);c.lineTo(-1,-8);c.lineTo(1,-8);c.lineTo(5,-11);c.lineTo(6,-4);c.closePath();c.fill();
                c.fillStyle='#ecca86';c.beginPath();c.arc(-2.6,-5.5,1.2,0,Math.PI*2);c.arc(2.6,-5.5,1.2,0,Math.PI*2);c.fill();
            } else {
                const x=w*.055,y=h*.64,scale=Math.min(1.3,Math.max(.85,w/700));
                c.translate(x,y);c.scale(scale,scale);c.strokeStyle='rgba(38,73,62,.85)';c.lineWidth=1.7;c.lineCap='round';
                for (const [dx,dy] of [[0,0],[17,-9]]) {c.beginPath();c.moveTo(dx-7,dy-2);c.quadraticCurveTo(dx-3,dy-4,dx,dy+1);c.quadraticCurveTo(dx+3,dy-4,dx+7,dy-2);c.stroke();}
            }
            c.restore();
        }
        let meteorTimer=null, meteorNode=null, heroVisible=false;
        const canMeteor = () => dark() && !reduceMotion && !document.hidden && heroVisible && document.body.dataset.siteMode === 'explore';
        function clearMeteor(){ clearTimeout(meteorTimer); meteorTimer=null; meteorNode?.remove();meteorNode=null; }
        function scheduleMeteor(){
            if(!canMeteor()){clearMeteor();return;}
            if(meteorTimer!==null || meteorNode) return;
            meteorTimer=setTimeout(()=>{
                meteorTimer=null;
                if(!canMeteor()) return;
                const node=document.createElement('span');node.className='shooting-star';node.setAttribute('aria-hidden','true');
                node.style.setProperty('--meteor-x',`${35+Math.random()*45}%`);
                node.style.setProperty('--meteor-y',`${4+Math.random()*9}%`);
                meteorNode=node;hero.append(node);
                node.addEventListener('animationend',()=>{node.remove();if(meteorNode===node)meteorNode=null;scheduleMeteor();},{once:true});
            }, 25000+Math.random()*55000);
        }
        if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;scheduleMeteor();},{threshold:0}).observe(hero);
        else {heroVisible=true;}
        document.addEventListener('visibilitychange',scheduleMeteor);
        window.addEventListener('site-mode-change',scheduleMeteor);
        motion.addEventListener('change',scheduleMeteor);
        function syncSky() {
            if(skyControl) skyControl.hidden=!dark();
            if(!dark()) showConstellations=false;
            skyButton?.setAttribute('aria-pressed',String(showConstellations));
            if(skyLegend)skyLegend.hidden=!showConstellations;
            hero.classList.toggle('sky-open',showConstellations);
            scheduleMeteor();
        }
        skyButton?.addEventListener('click',()=>{
            showConstellations=!showConstellations;syncSky();requestDraw();
            if(showConstellations) {
                const header = document.querySelector('.site-header');
                if(hero.getBoundingClientRect().top < (header?.getBoundingClientRect().bottom || 0) - 1) {
                    window.scrollTo({top:0,behavior:reduceMotion?'instant':'smooth'});
                }
            }
        });
        let fadeLayer=null, fadeTimer;
        function clearFade(){clearTimeout(fadeTimer);fadeLayer?.remove();fadeLayer=null;}
        window.addEventListener('site-theme-before-change',event=>{
            clearFade();
            if(reduceMotion || document.hidden || document.body.dataset.siteMode!=='explore' || !heroVisible || !terrain.width || !terrain.height) return;
            const overlay=document.createElement('canvas');overlay.width=terrain.width;overlay.height=terrain.height;
            overlay.className='terrain-dissolve '+(event.detail.theme==='dark'?'towards-night':'towards-day');overlay.setAttribute('aria-hidden','true');
            overlay.getContext('2d').drawImage(terrain,0,0);hero.insertBefore(overlay, terrain.nextSibling);fadeLayer=overlay;
            fadeTimer=setTimeout(clearFade,900);
        });
        motion.addEventListener('change',()=>{if(reduceMotion){pointer.active=false;clearFade();requestDraw();}});
        window.addEventListener('site-mode-change',e=>{if(e.detail.mode!=='explore')clearFade();});
        document.addEventListener('visibilitychange',()=>{if(document.hidden)clearFade();});
        const contours = [
            { cx: .23, cy: .95, rx: .25, ry: .11, phase: .7 },
            { cx: .78, cy: .94, rx: .28, ry: .12, phase: 1.8 }
        ];

        function ridge(c, points, fill) {
            c.fillStyle = fill;
            c.beginPath();
            c.moveTo(0, h);
            for (const [x, y] of points) c.lineTo(x * w, y * h);
            c.lineTo(w, h);
            c.closePath();
            c.fill();
        }

        function cloud(c, x, y, size, alpha) {
            c.save();
            c.translate(x, y);
            c.scale(size, size);
            c.fillStyle = 'rgba(255,255,246,' + alpha + ')';
            c.beginPath();
            c.moveTo(-1.58, .1);
            c.bezierCurveTo(-1.23, -.08, -1.06, -.28, -.62, -.23);
            c.bezierCurveTo(-.42, -.56, .04, -.66, .29, -.38);
            c.bezierCurveTo(.62, -.47, .91, -.2, 1.01, -.11);
            c.bezierCurveTo(1.53, -.07, 1.62, .11, 1.94, .14);
            c.bezierCurveTo(.65, .24, -.88, .21, -1.58, .1);
            c.closePath();
            c.fill();
            c.restore();
        }

        function star(c, x, y, radius, alpha, tint, bright = false) {
            c.fillStyle = 'rgba(' + tint + ',' + alpha + ')';
            c.beginPath();
            c.arc(x, y, radius, 0, Math.PI * 2);
            c.fill();
            if (bright) {
                c.strokeStyle = 'rgba(' + tint + ',' + alpha * .54 + ')';
                c.lineWidth = .65;
                c.beginPath();
                c.moveTo(x - radius * 3.4, y); c.lineTo(x + radius * 3.4, y);
                c.moveTo(x, y - radius * 3.4); c.lineTo(x, y + radius * 3.4);
                c.stroke();
            }
        }

        function paintScenery() {
            if (w < 1 || h < 1) return;
            scenery.width = terrain.width;
            scenery.height = terrain.height;
            sc.setTransform(dpr, 0, 0, dpr, 0, 0);
            const night = dark();
            const rnd = random(271828);
            const sky = sc.createLinearGradient(0, 0, 0, h);
            if (night) {
                sky.addColorStop(0, '#050c1b');
                sky.addColorStop(.46, '#0a1931');
                sky.addColorStop(.8, '#142e43');
                sky.addColorStop(1, '#1b3542');
            } else {
                sky.addColorStop(0, '#a8d5f0');
                sky.addColorStop(.46, '#d1e9f4');
                sky.addColorStop(.8, '#eff2dc');
                sky.addColorStop(1, '#d0e2cc');
            }
            sc.fillStyle = sky;
            sc.fillRect(0, 0, w, h);

            if (night) {
                // A dark-sky view, with a sparse luminous band and brighter
                // foreground stars. Static positions, no flicker or timers.
                const amount = Math.min(900, Math.max(230, Math.round(w * h / 1550)));
                for (let i = 0; i < amount; i++) {
                    const u = rnd(), v = rnd() * .77;
                    const big = rnd() > .966;
                    const radius = big ? 1.25 + rnd() * .55 : .38 + rnd() * .7;
                    const alpha = big ? .92 : .49 + rnd() * .45;
                    const tint = rnd() > .2 ? '240,247,255' : '255,229,185';
                    star(sc, u * w, v * h, radius, alpha, tint, big);
                }
                // The dusty Milky Way runs obliquely through the upper sky.
                for (let i = 0; i < Math.round(amount * .95); i++) {
                    const u = rnd();
                    const v = .08 + u * .34 + (rnd() + rnd() + rnd() - 1.5) * .17;
                    if (v < 0 || v > .73) continue;
                    star(sc, u * w, v * h, .22 + rnd() * .46, .20 + rnd() * .46, '212,229,255');
                }
                // Small crescent: bright enough to orient the scene, not a full-moon wash.
                const mx = w * .867, my = h * .105, mr = Math.min(16, w * .019);
                sc.save();
                sc.beginPath();
                sc.arc(mx, my, mr, 0, Math.PI * 2);
                sc.clip();
                sc.fillStyle = '#fff1c7';
                sc.beginPath();
                sc.arc(mx, my, mr, 0, Math.PI * 2);
                sc.arc(mx + mr * .47, my - mr * .23, mr * .96, 0, Math.PI * 2, true);
                sc.fill('evenodd');
                sc.restore();
            } else {
                const scale = Math.min(62, w * .072, h * .09);
                cloud(sc, w * .20, h * .13, scale * 1.05, .62);
                cloud(sc, w * .53, h * .09, scale * .58, .70);
                cloud(sc, w * .80, h * .18, scale * 1.12, .65);
                cloud(sc, w * .92, h * .36, scale * .73, .43);
            }

            // Alpine ridgelines. The valley opens towards the centre so the
            // introduction and portrait remain the first things you read.
            ridge(sc, [[0,.70],[.07,.63],[.12,.69],[.20,.58],[.26,.67],[.32,.64],[.39,.76],[.49,.76],[.58,.70],[.66,.64],[.73,.68],[.80,.56],[.87,.65],[.92,.61],[1,.70]], night ? '#203b53' : '#9ab8bd');
            ridge(sc, [[0,.77],[.08,.70],[.18,.76],[.24,.71],[.31,.76],[.40,.80],[.49,.82],[.60,.77],[.68,.73],[.75,.78],[.84,.68],[.91,.76],[1,.72]], night ? '#16343e' : '#759a8b');
            ridge(sc, [[0,.85],[.11,.77],[.23,.85],[.36,.87],[.49,.90],[.64,.86],[.76,.83],[.88,.77],[1,.84]], night ? '#10292e' : '#7caa82');

            // A distant forest, followed by larger trees framing both edges.
            for (let i = 0; i < 75; i++) {
                const u = (i + .4 * rnd()) / 74;
                const y = h * (.94 - .055 * Math.cos((u - .5) * Math.PI * 2) * -1);
                const height = h * (.026 + rnd() * .049);
                pine(sc, u * w, y, height, height * .20, night ? '#0d242a' : '#548066', i * 37 + 41);
            }
            for (const direction of [1, -1]) {
                for (let i = 0; i < 10; i++) {
                    const x = (direction === 1 ? 0 : w) + direction * (w * (.008 + i * .018));
                    const depth = 1 - i / 11;
                    const height = h * (.08 + .16 * depth + rnd() * .045);
                    const base = h * (1.01 - rnd() * .026);
                    pine(sc, x, base, height, Math.min(height * .23, w * .065),
                        night ? (i % 2 ? '#0b2028' : '#071921') : (i % 2 ? '#497b5c' : '#316b4d'), i * 51 + direction * 19);
                }
            }
            // The path begins softly at the valley floor.
            ridge(sc, [[0,.99],[.17,.965],[.37,.94],[.54,.955],[.76,.98],[1,.99]], night ? '#132b30' : '#acc5a3');
            drawWildlife(sc);
            cachedTheme = night;
        }

        function drawLoop(c, level) {
            const steps = 100, scale = 1 + level * .14;
            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
                const a = i / steps * Math.PI * 2;
                const wobble = 1 + .045 * Math.sin(a * 3 + c.phase) + .025 * Math.sin(a * 7 - c.phase * 1.7);
                let x = (c.cx + Math.cos(a) * c.rx * scale * wobble) * w;
                let y = (c.cy + Math.sin(a) * c.ry * scale * wobble) * h;
                if (pointer.active && !reduceMotion) {
                    const dx = x - pointer.x * w, dy = y - pointer.y * h;
                    const dist = Math.max(30, Math.hypot(dx, dy));
                    const push = Math.max(0, 82 - dist) * .055;
                    x += dx / dist * push; y += dy / dist * push;
                }
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        function drawTerrain() {
            if (w < 1 || h < 1) return;
            if (cachedTheme !== dark()) paintScenery();
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(scenery, 0, 0, w, h);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, h * .81, w, h * .19);
            ctx.clip();
            ctx.lineWidth = .8;
            ctx.strokeStyle = dark() ? 'rgba(126,168,164,.15)' : 'rgba(35,88,56,.12)';
            contours.forEach(c => { for (let i = 0; i < 6; i++) drawLoop(c, i); });
            ctx.restore();
            if(dark()) drawConstellations(ctx,showConstellations);
        }

        function resizeTerrain() {
            const rect = hero.getBoundingClientRect();
            w = rect.width; h = rect.height;
            if (w < 1 || h < 1) return;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            terrain.width = Math.max(1, Math.floor(w * dpr));
            terrain.height = Math.max(1, Math.floor(h * dpr));
            terrain.style.width = w + 'px';
            terrain.style.height = h + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            paintScenery();
            drawTerrain();
        }

        let pending = false;
        function requestDraw() {
            if (pending) return;
            pending = true;
            requestAnimationFrame(() => { pending = false; drawTerrain(); });
        }
        {
            hero.addEventListener('pointermove', e => {
                if (reduceMotion || e.pointerType === 'touch') return;
                const r = hero.getBoundingClientRect();
                pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, active: true };
                requestDraw();
            });
            hero.addEventListener('pointerleave', () => { pointer.active = false; requestDraw(); });
            hero.addEventListener('pointercancel', () => { pointer.active = false; requestDraw(); });
        }
        window.addEventListener('resize', resizeTerrain);
        window.addEventListener('site-theme-change', () => {syncSky();drawTerrain();});
        window.addEventListener('site-mode-change', event => {
            if (event.detail?.mode === 'explore') requestAnimationFrame(resizeTerrain);
        });
        if ('ResizeObserver' in window) new ResizeObserver(resizeTerrain).observe(hero);
        syncSky();
        resizeTerrain();
    }

    // Damped compass needle that points toward the pointer.
    const needle = document.getElementById('compass-needle');
    const compass = document.querySelector('.field-compass');

    if (needle && compass) {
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
            return !reduceMotion && !document.hidden &&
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

        motion.addEventListener('change',resume);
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
        motion.addEventListener('change', () => {if(reduceMotion)card.style.removeProperty('transform');});
        card.addEventListener('pointermove', e => {
            if(reduceMotion || e.pointerType==='touch') return;
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            card.style.transform = `rotateX(${(-y * 2.4).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg) rotate(-1.2deg)`;
        });
        card.addEventListener('pointerleave', () => { card.style.removeProperty('transform'); });
        card.addEventListener('pointercancel', () => card.style.removeProperty('transform'));
    });

    const campfire = document.getElementById('campfire-button');
    const fireLabel = document.getElementById('campfire-label');
    const fireMessage = document.getElementById('campfire-message');
    campfire?.addEventListener('click', () => {
        const lit = campfire.getAttribute('aria-pressed') !== 'true';
        campfire.setAttribute('aria-pressed', String(lit));
        campfire.setAttribute('aria-label', lit ? 'Put out the campfire' : 'Light the campfire');
        fireLabel.textContent = lit ? 'Put out the fire' : 'Light the campfire';
        fireMessage.textContent = lit ? 'End of the trail. Stay a while.' : 'For dates, papers, and the technical details, switch to Read.';
    });

    // Draw the route as the reader moves through it and update the current waypoint.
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
