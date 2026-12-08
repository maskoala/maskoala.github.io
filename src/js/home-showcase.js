// ── Homepage: typed intro + showcase ──
// Markup: pages/index.njk (.hero-intro) and _includes/home-showcase.njk · styles: css/home.css
//
// On load the intro under the name types out once, line by line, then the showcase starts.
//
// Showcase: one card is open at a time. Opening a card runs this sequence:
//   1. .is-active  the card grows (CSS transition, GROW_MS)
//   2. .is-open    the summary types out and the orange line starts filling (HOLD_MS)
//   3. .tags-in    TAG_GAP_MS after the last character, the skill tags swipe in one by one
// When the line is full, the next card opens.
(function () {
    var GROW_MS = 600;        // keep in step with --grow in home.css
    var HOLD_MS = 5000;       // how long the orange line takes to fill
    var CHAR_MS = 12;         // typing speed, per character
    var TAG_GAP_MS = 200;     // pause between the text finishing and the first tag
    var HOVER_INTENT_MS = 120;
    var INTRO_MS = 600;       // let the name fade in before anything types

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // Arriving through a page transition: no fade-in, so no typing either. Show everything at once.
    var instant = reducedMotion || document.documentElement.classList.contains('skip-intro');

    // ── Typing ──
    // Splits an element's text into a typed part and a not-yet-typed part.
    // Both stay in the DOM (the second one transparent), so the block keeps its final size from the start.
    function typable(el) {
        var chars = Array.from(el.textContent.trim());
        var typed = document.createElement('span');
        var untyped = document.createElement('span');
        untyped.className = 'untyped';
        el.textContent = '';
        el.appendChild(typed);
        el.appendChild(untyped);
        function set(n) {
            typed.textContent = chars.slice(0, n).join('');
            untyped.textContent = chars.slice(n).join('');
        }
        set(chars.length);   // starts fully shown; callers blank it when they are about to type
        return { total: chars.length, set: set };
    }
    // Types `text` from the first character. `alive()` returning false stops it. Calls `done` after the last character.
    function type(text, alive, done) {
        var start = performance.now();
        text.set(0);
        function frame(now) {
            if (!alive()) return;
            var n = Math.min(text.total, Math.floor((now - start) / CHAR_MS) + 1);
            text.set(n);
            if (n < text.total) requestAnimationFrame(frame);
            else done();
        }
        requestAnimationFrame(frame);
    }
    function always() { return true; }

    // ── Intro under the name ──
    function playIntro(done) {
        var intro = document.querySelector('.hero-intro');
        if (!intro) return done();
        var lines = Array.prototype.slice.call(intro.querySelectorAll('[data-type]'))
            .filter(function (el) { return el.getClientRects().length; })   // skip lines hidden on this screen size
            .map(typable);
        if (instant) return done();
        lines.forEach(function (line) { line.set(0); });
        var i = 0;
        function next() {
            if (i === lines.length) return done();
            type(lines[i++], always, next);
        }
        setTimeout(next, INTRO_MS);
    }

    // ── Showcase ──
    var root = document.querySelector('.showcase');
    var slides = root ? Array.prototype.slice.call(root.querySelectorAll('.slide')) : [];

    var current = -1;
    var run = 0;              // bumped on every switch, so callbacks from an earlier card do nothing
    var openTimer = 0, tagTimer = 0, hoverTimer = 0;
    var progress = null;
    var hovering = false;

    slides.forEach(function (slide, i) {
        slide._fill = slide.querySelector('.progress-fill');
        slide._video = slide.querySelector('video.card-img--focus');
        slide._text = typable(slide.querySelector('.summary-text'));

        var card = slide.querySelector('.card');
        card.addEventListener('mouseenter', function () {
            if (!canHover) return;
            hovering = true;
            syncPlayState();
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(function () { activate(i); }, HOVER_INTENT_MS);
        });
        card.addEventListener('mouseleave', function () {
            if (!canHover) return;
            hovering = false;
            clearTimeout(hoverTimer);
            syncPlayState();
        });
        card.addEventListener('focus', function () { activate(i); });
        // Touch: the first tap opens a closed card, the second tap follows its link.
        card.addEventListener('click', function (e) {
            if (canHover || i === current) return;
            e.preventDefault();
            e.stopPropagation();   // keep transition.js from navigating
            activate(i);
        });
    });

    // The open card's clip plays from its first frame; a closed card's clip is stopped once it has faded out.
    function playClip(slide) {
        var v = slide._video;
        if (!v || reducedMotion) return;   // reduced motion: the poster frame stays
        clearTimeout(slide._clipTimer);
        slide._clipAsked = true;
        if (v.error) v.load();             // an earlier fetch failed: ask again
        try { v.currentTime = 0; } catch (e) {}
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
    }
    function stopClip(slide) {
        var v = slide._video;
        if (!v) return;
        clearTimeout(slide._clipTimer);
        slide._clipTimer = setTimeout(function () { v.pause(); }, 450);
    }
    // Start fetching a clip before its card opens, so it is ready to play.
    // Only for a clip that has never been asked for: calling load() on one that is already
    // loaded throws it away and fetches it again.
    function warmClip(slide) {
        var v = slide._video;
        if (!v || reducedMotion || slide._clipAsked) return;
        slide._clipAsked = true;
        v.preload = 'auto';
        v.load();
    }

    function close(slide) {
        slide.classList.remove('is-active', 'is-open');
        stopClip(slide);
        // The summary fades out over 0.2s; keep the tags in place until it is gone.
        clearTimeout(slide._closeTimer);
        slide._closeTimer = setTimeout(function () { slide.classList.remove('tags-in'); }, 220);
    }

    function stopProgress() {
        if (!progress) return;
        progress.onfinish = null;
        progress.cancel();
        progress = null;
    }

    function syncPlayState() {
        var clip = current >= 0 && slides[current]._video;
        if (clip && !reducedMotion) {
            if (document.hidden) clip.pause();
            else if (clip.paused) { var p = clip.play(); if (p && p.catch) p.catch(function () {}); }
        }
        if (!progress) return;
        if (hovering || document.hidden) progress.pause();
        else progress.play();
    }

    function activate(i) {
        if (i === current) return;
        var token = ++run;
        clearTimeout(openTimer);
        clearTimeout(tagTimer);
        stopProgress();
        if (current >= 0) close(slides[current]);

        current = i;
        var slide = slides[i];
        clearTimeout(slide._closeTimer);
        slide.classList.remove('is-open', 'tags-in');
        slide.classList.add('is-active');
        playClip(slide);
        warmClip(slides[(i + 1) % slides.length]);

        if (reducedMotion) {
            // No typing, no auto-advance: show everything at once and let the visitor move between cards.
            slide._text.set(slide._text.total);
            slide.classList.add('is-open', 'tags-in');
            return;
        }
        slide._text.set(0);
        openTimer = setTimeout(function () { open(slide, token); }, GROW_MS);
    }

    function open(slide, token) {
        if (token !== run) return;
        slide.classList.add('is-open');

        progress = slide._fill.animate(
            [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: HOLD_MS, easing: 'linear', fill: 'forwards' }
        );
        progress.onfinish = function () {
            if (token === run) activate((current + 1) % slides.length);
        };
        syncPlayState();

        type(slide._text, function () { return token === run; }, function () {
            tagTimer = setTimeout(function () {
                if (token === run) slide.classList.add('tags-in');
            }, TAG_GAP_MS);
        });
    }

    document.addEventListener('visibilitychange', syncPlayState);

    // The intro types first; the first card opens when it is done (unless the visitor already opened one).
    playIntro(function () {
        if (slides.length && current === -1) activate(0);
    });
})();
