// Contents list beside the case-study body (.page-nav): marks the section being read and scrolls to a section on click.
// Markup: nav#page-nav in each case page · styles: css/shared.css
(function () {
    var nav = document.getElementById('page-nav');
    if (!nav) return;

    var topNav = document.querySelector('.nav');
    var sections = Array.from(document.querySelectorAll('.section[id]'));
    var items = Array.from(nav.querySelectorAll('[data-target]'));

    function navHeight() { return topNav ? topNav.offsetHeight : 72; }

    function update() {
        // 'overview' until the first section reaches the top
        var threshold = navHeight() + 24;
        var active = 'overview';
        for (var i = 0; i < sections.length; i++) {
            if (sections[i].getBoundingClientRect().top <= threshold) active = sections[i].id;
        }
        items.forEach(function (item) {
            item.classList.toggle('page-nav-item--active', item.dataset.target === active);
        });
    }

    nav.addEventListener('click', function (e) {
        var item = e.target.closest('[data-target]');
        if (!item) return;
        e.preventDefault();
        var target = item.dataset.target;
        if (target === 'overview') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        var section = document.getElementById(target);
        if (!section) return;
        var top = window.scrollY + section.getBoundingClientRect().top - navHeight() - 16;
        window.scrollTo({ top: top, behavior: 'smooth' });
    });

    window.addEventListener('scroll', update, { passive: true });
    update();
})();
