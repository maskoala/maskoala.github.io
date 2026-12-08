// ── Page Transition ──
(function() {
    var doc = document.documentElement;
    var overlay = document.querySelector('.page-transition');
    if (!overlay) return;

    // Phase 2: arriving on new page — clip the overlay away to reveal content
    if (sessionStorage.getItem('page-transition')) {
        sessionStorage.removeItem('page-transition');
        overlay.classList.add('leaving');
        overlay.addEventListener('animationend', function handler(e) {
            if (e.animationName === 'clipOut') {
                overlay.classList.remove('leaving');
                doc.classList.remove('transition-arriving');
                doc.classList.remove('transitioning');
                overlay.removeEventListener('animationend', handler);
            }
        });
    }

    // bfcache restore: browser back/forward restores page from memory with
    // overlay still in 'entering' state and navigating=true — reset everything
    window.addEventListener('pageshow', function(e) {
        if (e.persisted) {
            overlay.classList.remove('entering', 'leaving');
            overlay.style.width = '';
            overlay.style.height = '';
            doc.classList.remove('transitioning', 'transition-arriving');
            navigating = false;
        }
    });

    // Phase 1: clip overlay in, show text, hold, then navigate
    var navigating = false;
    document.addEventListener('click', function(e) {
        if (navigating) return;

        var link = e.target.closest('a[href], [data-href]');
        if (!link) return;

        var href = link.getAttribute('href') || link.getAttribute('data-href');
        if (!href || href === '#' || href.startsWith('http')) return;
        if (href.startsWith('mailto:')) { if (!link.hasAttribute('href')) window.location.href = href; return; }   // an <a> opens it by itself
        if (href === window.location.pathname) return;

        e.preventDefault();
        navigating = true;

        // Lock overlay to current viewport dimensions before overflow:hidden
        // removes the scrollbar and changes window.innerWidth
        overlay.style.width  = window.innerWidth  + 'px';
        overlay.style.height = window.innerHeight + 'px';

        doc.classList.add('transitioning');
        sessionStorage.setItem('page-transition', '1');
        overlay.classList.add('entering');

        overlay.addEventListener('animationend', function handler(e) {
            if (e.animationName === 'textFadeIn') {
                overlay.removeEventListener('animationend', handler);
                setTimeout(function() {
                    window.location.href = href;
                }, 400);
            }
        });
    });

    // Convert onclick work-items to data-href
    document.querySelectorAll('.work-item[onclick]').forEach(function(item) {
        var str = item.getAttribute('onclick');
        var m = str && str.match(/window\.location\.href\s*=\s*'([^']+)'/);
        if (m) {
            item.removeAttribute('onclick');
            item.setAttribute('data-href', m[1]);
        }
    });
})();
