// Screenshot light box.
// Any block with `data-zoom` opens the first <img> inside it at its natural size
// (a tall image scrolls inside the overlay). Close with a click, the × button, or Esc.
// Styles live in the page's css (see css/yn.css); load this script with `defer`.
(function () {
    var triggers = document.querySelectorAll('[data-zoom]');
    if (!triggers.length) return;

    var isZh = (document.documentElement.lang || '').indexOf('zh') === 0;
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
        '<button class="lightbox-close" type="button" aria-label="' + (isZh ? '關閉' : 'Close') + '">×</button>' +
        '<div class="lightbox-inner"><img alt=""></div>';
    document.body.appendChild(box);

    var img = box.querySelector('img');
    var closeBtn = box.querySelector('.lightbox-close');
    var lastTrigger = null;

    function open(trigger) {
        var source = trigger.querySelector('img');
        if (!source) return;
        lastTrigger = trigger;
        img.src = source.currentSrc || source.src;
        img.alt = source.alt || '';
        box.classList.add('is-open');
        box.scrollTop = 0;
        document.documentElement.style.overflow = 'hidden';
        closeBtn.focus();
    }

    function close() {
        if (!box.classList.contains('is-open')) return;
        box.classList.remove('is-open');
        document.documentElement.style.overflow = '';
        if (lastTrigger) lastTrigger.focus();
    }

    Array.prototype.forEach.call(triggers, function (trigger) {
        trigger.addEventListener('click', function () { open(trigger); });
        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open(trigger);
            }
        });
    });

    box.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
    });
})();
