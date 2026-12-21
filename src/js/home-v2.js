// ── Homepage, second version: clip stack, list, koala, bubble, background ──
// Markup: _includes/home-v2-body.njk · styles: css/home-v2.css
//
// The stack has one number, `pos`: which project is in front (2.4 is "between the third and the fourth").
// `target` is where it is heading; `pos` eases towards it every frame. Everything is drawn from `pos`:
//   - a clip's depth is its index minus pos. Depth 0 is in front and faces the viewer; the others sit further
//     along the J (PATH), smaller each time. A clip that passes the front leaves upward and fades, then fades
//     back in at the far end.
//   - while pos is moving, the clips lean and stretch with the speed, and the picture slides inside its frame.
// What changes target: the timer (the orange line under the project in the list fills in HOLD_MS, then the next
// project comes forward), dragging the stack, pointing at a project in the list, or clicking a clip further back.
(function () {
    var root = document.documentElement;
    var stage = document.getElementById('stage');
    var wrap = document.querySelector('.stack-wrap');
    var stack = document.getElementById('stack');
    if (!stage || !wrap || !stack) return;

    var HOLD_MS = 5000;
    var HOVER_INTENT_MS = 120;
    var DRAG_PER_CARD = 260;     // design pixels of drag that move the stack by one project
    // Where a clip sits at depth 0, 1, 2 …: [x, y, scale], in design pixels from the front clip's centre.
    // Down and slightly right, then hooking left at the bottom: a J leaning about 10° to the left.
    // The last entry is where a clip waits before it fades in at the far end.
    var PATH = [[0, 0, 1], [70, 90, 0.86], [118, 180, 0.74], [85, 262, 0.64], [0, 320, 0.56], [-55, 350, 0.52]];

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var instant = reduced || root.classList.contains('skip-intro');

    var cards = Array.prototype.slice.call(stack.querySelectorAll('.pcard'));
    var medias = cards.map(function (c) { return Array.prototype.slice.call(c.querySelectorAll('.pcard-media')); });
    var works = Array.prototype.slice.call(document.querySelectorAll('.work'));
    var fills = works.map(function (w) { return w.querySelector('.work-fill'); });
    var koala = document.getElementById('koala');
    var bubble = document.getElementById('bubble');
    var bubbleText = bubble ? bubble.querySelector('.bubble-text') : null;
    var N = cards.length;
    if (!N) return;

    function mod(a, n) { return ((a % n) + n) % n; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    var pos = 0, target = 0, prevPos = 0, speed = 0;
    var active = -1;             // project in front, once the page has started
    var started = false;
    var progress = 0;            // timer, 0 … 1
    var shownP = 0;              // what the line shows; eases towards progress, or to 1 while its row is pointed at
    var hoverRow = -1, overStack = false, dragging = false;
    var zoom = 0;
    var unit = 1;                // screen pixels per design pixel, from the stack's width
    function measure() { unit = (wrap.offsetWidth || 480) / 480; }

    // ── Project in front ──
    function play() {
        cards.forEach(function (card, i) {
            var v = card.querySelector('video');
            if (!v) return;
            if (i === active) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
            else v.pause();
        });
    }
    function setActive(i) {
        if (i === active) return;
        active = i;
        progress = 0; shownP = 0;
        works.forEach(function (w, k) { w.classList.toggle('is-active', k === i); });
        if (fills[i]) fills[i].style.setProperty('--p', 0);
        cards.forEach(function (card, k) { card.tabIndex = k === i ? 0 : -1; });
        play();
        say();
    }
    // Go to project i by the shorter way round.
    function goTo(i) {
        var cur = Math.round(target);
        var diff = mod(i - cur, N);
        if (diff > N / 2) diff -= N;
        target = cur + diff;
        progress = 0;
    }

    // ── Pointer: list ──
    var hoverTimer = 0;
    works.forEach(function (w, i) {
        var link = w.querySelector('.work-link');
        if (canHover) {
            w.addEventListener('mouseenter', function () {
                hoverRow = i;
                w.classList.add('is-hover');
                clearTimeout(hoverTimer);
                hoverTimer = setTimeout(function () { goTo(i); }, HOVER_INTENT_MS);
            });
            w.addEventListener('mouseleave', function () {
                clearTimeout(hoverTimer);
                w.classList.remove('is-hover');
                if (hoverRow === i) hoverRow = -1;
            });
        }
        if (link) link.addEventListener('focus', function () { goTo(i); });
    });

    // ── Pointer: stack (hover, drag, click) ──
    if (canHover) {
        wrap.addEventListener('mouseenter', function () { overStack = true; });
        wrap.addEventListener('mouseleave', function () { overStack = false; });
    }
    var startX = 0, startY = 0, startTarget = 0, moved = false, byTouch = false, dragXT = 0, dragX = 0;
    wrap.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        dragging = true; moved = false;
        byTouch = e.pointerType !== 'mouse';
        startX = e.clientX; startY = e.clientY; startTarget = pos;
        target = pos;
        root.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        // Mouse: up brings the next one forward (the front clip leaves upward); sideways works too.
        // Touch: sideways only, so the page can still scroll.
        var along = byTouch ? -dx : (Math.abs(dy) >= Math.abs(dx) ? -dy : -dx);
        target = startTarget + along / (DRAG_PER_CARD * unit);
        dragXT = byTouch ? 0 : dx * 0.22;
    }, { passive: true });
    function release() {
        if (!dragging) return;
        dragging = false;
        dragXT = 0;
        root.classList.remove('is-dragging');
        target = Math.round(target + speed * 9);     // carry on a little in the direction of the throw
        progress = 0;
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    stack.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // After a drag there is no click. A clip further back comes forward on click; only the front one is a link.
    // Capture phase, so the page-transition handler on document never sees the clicks that are swallowed here.
    stack.addEventListener('click', function (e) {
        var card = e.target.closest('.pcard');
        if (!card) return;
        var i = cards.indexOf(card);
        if (moved) { e.preventDefault(); e.stopPropagation(); return; }
        if (i !== active) { e.preventDefault(); e.stopPropagation(); goTo(i); }
    }, true);

    // ── Koala and bubble ──
    function wave() {
        if (!koala || reduced) return;
        koala.classList.remove('is-waving');
        void koala.offsetWidth;
        koala.classList.add('is-waving');
    }
    // Now and then, at uneven intervals, the koala looks at the visitor: round eyes, the head sways, the arm waves.
    var LOOK_MIN_MS = 6000, LOOK_MAX_MS = 15000, LOOK_MS = 2500;
    var lookTimer = 0;
    function scheduleLook() {
        clearTimeout(lookTimer);
        lookTimer = setTimeout(look, LOOK_MIN_MS + Math.random() * (LOOK_MAX_MS - LOOK_MIN_MS));
    }
    function look() {
        scheduleLook();
        if (!koala || reduced || document.hidden || !koala.classList.contains('is-up')) return;
        koala.classList.remove('is-sway');
        void koala.offsetWidth;
        koala.classList.add('is-look');
        koala.classList.add('is-sway');
        setTimeout(wave, 500);
        setTimeout(function () {
            koala.classList.remove('is-look');
            koala.classList.remove('is-sway');
        }, LOOK_MS);
    }
    var sayTimer = 0;
    function say() {
        if (!bubble || !started || active < 0) return;
        var text = cards[active].dataset.note || '';
        bubble.classList.remove('is-on');
        clearTimeout(sayTimer);
        sayTimer = setTimeout(function () {
            bubbleText.textContent = text;
            if (text) bubble.classList.add('is-on');
        }, reduced ? 0 : 220);
        if (koala && !reduced && koala.classList.contains('is-up')) {
            koala.classList.remove('is-hop');
            void koala.offsetWidth;
            koala.classList.add('is-hop');
        }
    }

    // ── List fit ──
    // The list is the tallest column. If long copy pushes it past the bottom of the window, its type steps down
    // two pixels at a time (never below 12) until it fits. Runs after fonts load and on resize.
    // In a window taller than 16:9 the list then moves down to the bottom-right corner (see placeList).
    var worksEl = document.querySelector('.works');
    var LIST_BOTTOM = 74;       // gap under the list in a tall window, in design pixels (the same as its right margin)
    var LIST_RAMP = 120;        // spare height, in design pixels, over which the list reaches that corner
    function placeList() {
        var u = parseFloat(getComputedStyle(root).getPropertyValue('--u')) || 1;
        var extra = Math.max(0, window.innerHeight - 1080 * u);
        if (!extra) return;
        var bottom = worksEl.getBoundingClientRect().bottom;      // where the list ends before it is moved
        // slack: room under the list in the 16:9 design. It is taken up gradually, so the list does not jump
        // when the window passes 16:9.
        var slack = Math.max(0, (1080 - LIST_BOTTOM) * u - bottom);
        var shift = extra + slack * Math.min(1, extra / (LIST_RAMP * u));
        // A long list (English) already reaches past that line in the design: it moves less, and stops
        // LIST_BOTTOM above the bottom of the window like a short one.
        shift = Math.min(shift, Math.max(0, window.innerHeight - LIST_BOTTOM * u - bottom));
        worksEl.style.setProperty('--works-shift', Math.round(shift) + 'px');
    }
    function fitList() {
        if (!worksEl) return;
        worksEl.style.removeProperty('--works-shift');
        worksEl.style.removeProperty('--fs-h');
        worksEl.style.removeProperty('--fs-hz');
        worksEl.style.removeProperty('--fs-body');
        if (root.classList.contains('is-compact')) return;
        var cs = getComputedStyle(root);
        var h = parseFloat(cs.getPropertyValue('--fs-h')), hz = parseFloat(cs.getPropertyValue('--fs-hz')), body = parseFloat(cs.getPropertyValue('--fs-body'));
        var guard = 0;
        while (worksEl.getBoundingClientRect().bottom > window.innerHeight - 8 && body > 12 && guard++ < 8) {
            body -= 2; h = Math.max(18, h - 2); hz = Math.max(16, hz - 2);
            worksEl.style.setProperty('--fs-body', body + 'px');
            worksEl.style.setProperty('--fs-h', h + 'px');
            worksEl.style.setProperty('--fs-hz', hz + 'px');
        }
        placeList();
    }

    // ── First load ──
    function begin() {
        measure();
        fitList();
        root.classList.add('is-ready');
        var t = instant ? 0 : 1;
        setTimeout(function () { if (koala) koala.classList.add('is-up'); }, 900 * t);
        setTimeout(wave, 1600 * t);
        if (!reduced) scheduleLook();
        setTimeout(function () { started = true; setActive(mod(Math.round(target), N)); }, 1900 * t);
    }
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var began = false;
    function once() { if (!began) { began = true; begin(); } }
    fontsReady.then(once);
    setTimeout(once, 1500);      // don't wait for a slow font

    // ── Pointer position, eased: the stack and the background follow it a little ──
    var mx = 0, my = 0, tx = 0, ty = 0;      // -1 … 1
    var px = -9999, py = -9999;              // pointer in pixels, for the background
    if (canHover && !reduced) {
        window.addEventListener('mousemove', function (e) {
            tx = (e.clientX / window.innerWidth) * 2 - 1;
            ty = (e.clientY / window.innerHeight) * 2 - 1;
            px = e.clientX; py = e.clientY;
        }, { passive: true });
        document.addEventListener('mouseleave', function () { tx = 0; ty = 0; px = -9999; py = -9999; });
    }

    // ── Stack: draw every clip from pos ──
    function along(d) {                      // d = 0 … N - 0.5
        var i = Math.min(Math.floor(d), PATH.length - 2), f = d - i;
        var a = PATH[i], b = PATH[i + 1];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    }
    function drawStack() {
        var lean = clamp(speed * 42, -9, 9);                 // degrees
        var stretch = 1 + Math.min(Math.abs(speed) * 1.1, 0.1);
        var slide = clamp(-speed * 260, -5, 5);              // % of the picture's height; it has 6% to spare each way
        for (var i = 0; i < N; i++) {
            var d = mod(i - pos, N);
            if (d >= N - 0.5) d -= N;                        // -0.5 … N - 0.5
            var x, y, s, op = 1, z;
            if (d < 0) {                                     // passing the front: up and out
                var k = -d / 0.5;
                x = 0; y = -200 * k; s = 1 + 0.04 * k; op = 1 - k; z = 200;
            } else {
                var p = along(d);
                x = p[0]; y = p[1]; s = p[2];
                if (d > N - 1) op = 1 - (d - (N - 1)) / 0.5; // fading in at the far end
                z = 100 - Math.round(d * 10);
            }
            var front = Math.max(0, 1 - Math.abs(d));        // 1 for the clip in front, 0 for the rest
            var far = Math.max(d, 0);
            s *= 1 + zoom * 0.05 * front;
            var par = 1 + far * 0.45;                        // clips further back follow the pointer more
            var X = x * unit + mx * 14 * par + dragX * front;
            var Y = y * unit + my * 10 * par;
            var card = cards[i];
            card.style.transform = 'translate3d(' + X.toFixed(2) + 'px,' + Y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ') skewY(' + (lean * (1 - far * 0.12)).toFixed(2) + 'deg) scaleY(' + stretch.toFixed(4) + ')';
            card.style.opacity = op.toFixed(3);
            card.style.zIndex = z;
            card.style.pointerEvents = op < 0.3 ? 'none' : '';
            card.style.setProperty('--dim', (far * 0.13).toFixed(3));
            for (var m = 0; m < medias[i].length; m++) medias[i][m].style.transform = 'translate3d(0,' + (slide * (1 - far * 0.15)).toFixed(2) + '%,0)';
        }
    }

    // ── Background ──
    // Rows of lines in a shallow valley: each row is lowest in the middle of the window and rises towards both
    // sides, like the floor of a tunnel. On the left the rows wander and cross each other; towards the right they
    // settle into even curves. The pointer combs the rows around it smooth. ?bg=dots draws the same field as dots.
    var canvas = document.getElementById('bg');
    var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    var W = 0, H = 0;
    var dots = /[?&]bg=dots/.test(location.search);
    var ROWS = 30;
    var sx = -9999, sy = -9999;              // eased pointer for the comb
    function resize() {
        measure();
        fitList();
        if (!ctx) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    // Height of row r at x. p is the row's nearness (0 far … 1 near; below 0 for the rows of the distance).
    function rowY(r, p, x, t, base, bend, amp, oy) {
        var nx = (x - W / 2) / (W / 2);
        var y0 = base - bend * nx * nx + oy;
        var chaos = 1 - smooth(0.2, 0.92, x / W);           // 1 on the left, 0 on the right
        var dx = x - sx, dy = y0 - sy;
        chaos *= 1 - 0.94 * Math.exp(-(dx * dx + dy * dy) / (2 * combR * combR));
        var n = Math.sin(x * 0.0062 + t * 0.55 + r * 0.9) * Math.cos(x * 0.0023 - t * 0.31 + r * 0.37)
              + 0.55 * Math.sin(x * 0.0131 + t * 0.8 + r * 1.7);
        return y0 + n * amp * chaos + Math.sin(x * 0.004 + t * 0.4 + r * 0.3) * 1.6 * Math.max(p, 0);
    }
    function rowShape(r) {                                   // r = -FAR … ROWS - 1
        if (r < 0) {                                         // the distance: rows close up and fade out
            var q = -r / FAR, e = 1 - (1 - q) * (1 - q);
            return { p: -q, base: H * (0.74 - 0.11 * e), bend: H * (0.30 + 0.04 * q), amp: 5 * (1 - 0.6 * q), alpha: 0.04 * Math.pow(1 - q, 1.3) };
        }
        var p = r / (ROWS - 1);
        return { p: p, base: H * (0.74 + 0.36 * p * p), bend: H * (0.30 - 0.14 * p), amp: 5 + 44 * p, alpha: 0.04 + 0.26 * p };
    }
    var FAR = 14;
    var combR = 160;
    // A few small squares ride the rows from the tangled side to the ordered side. Two of them are orange.
    var riders = [];
    function newRider(k, anywhere) {
        return { r: 4 + Math.floor(Math.random() * (ROWS - 6)), x: anywhere ? Math.random() * W : -20, v: 22 + Math.random() * 34, hot: k < 2 };
    }
    function drawBg(time, dt) {
        if (!ctx) return;
        ctx.clearRect(0, 0, W, H);
        var t = time * 0.001;
        var step = Math.max(10, W / 150);
        combR = Math.max(140, W * 0.11);
        var ox = -mx * 18, oy = -my * 8;     // the whole field leans away from the pointer; the distance leans less
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#111';
        ctx.fillStyle = '#111';
        for (var r = -FAR; r < ROWS; r++) {
            var sh = rowShape(r);
            var k = r < 0 ? 0.45 : 1;
            ctx.globalAlpha = sh.alpha;
            if (!dots) ctx.beginPath();
            for (var x = -20; x <= W + 20; x += step) {
                var y = rowY(r, sh.p, x, t, sh.base, sh.bend, sh.amp, oy * k);
                if (dots) ctx.fillRect(x + ox * k - 1, y - 1, 2, 2);
                else if (x === -20) ctx.moveTo(x + ox * k, y);
                else ctx.lineTo(x + ox * k, y);
            }
            if (!dots) ctx.stroke();
        }
        if (!reduced) {
            if (!riders.length) for (var i = 0; i < 9; i++) riders.push(newRider(i, true));
            for (var j = 0; j < riders.length; j++) {
                var rd = riders[j];
                rd.x += rd.v * (dt || 16) / 1000;
                if (rd.x > W + 20) riders[j] = rd = newRider(j, false);
                var s2 = rowShape(rd.r);
                var ry = rowY(rd.r, s2.p, rd.x, t, s2.base, s2.bend, s2.amp, oy);
                var size = 2 + 3 * s2.p;
                ctx.globalAlpha = rd.hot ? 0.95 : 0.25 + 0.45 * s2.p;
                ctx.fillStyle = rd.hot ? '#f04714' : '#111';
                ctx.fillRect(rd.x + ox - size / 2, ry - size / 2, size, size);
            }
            ctx.fillStyle = '#111';
        }
        ctx.globalAlpha = 1;
    }

    // ── One loop ──
    var last = 0;
    function tick(time) {
        var dt = Math.min(50, time - last || 16);
        last = time;
        if (!document.hidden) {
            // pointer
            mx += (tx - mx) * 0.07;
            my += (ty - my) * 0.07;
            if (px < -9000) { sx += (-9999 - sx) * 0.04; sy += (-9999 - sy) * 0.04; }
            else if (sx < -5000) { sx = px; sy = py; }
            else { sx += (px - sx) * 0.12; sy += (py - sy) * 0.12; }
            dragX += (dragXT - dragX) * 0.2;

            // timer and line
            if (started) {
                var settled = Math.abs(target - pos) < 0.02;
                if (!dragging && !overStack && hoverRow < 0 && settled) {
                    progress += dt / HOLD_MS;
                    if (progress >= 1) { progress = 0; target = Math.round(target) + 1; }
                }
                var want = hoverRow === active ? 1 : progress;
                shownP = reduced ? want : shownP + (want - shownP) * 0.14;
                if (active >= 0 && fills[active]) fills[active].style.setProperty('--p', shownP.toFixed(4));
            }

            // stack
            if (reduced) pos = target;
            else pos += (target - pos) * (dragging ? 0.3 : 0.09);
            speed += ((pos - prevPos) - speed) * 0.3;
            prevPos = pos;
            if (started) setActive(mod(Math.round(target), N));
            zoom += (((overStack || hoverRow >= 0) && !dragging ? 1 : 0) - zoom) * 0.12;
            drawStack();
            if (!reduced) drawBg(time, dt);
        }
        requestAnimationFrame(tick);
    }
    resize();
    window.addEventListener('resize', resize);
    drawStack();
    drawBg(0);
    requestAnimationFrame(tick);
})();
