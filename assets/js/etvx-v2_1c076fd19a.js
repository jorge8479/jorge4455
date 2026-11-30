/* Etvx Store · rediseño v2: revelado al hacer scroll y pestañas que filtran tarjetas.
   Lo cargan las páginas rediseñadas (home.php y siguientes). No toca carrito ni pagos. */
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function reveal(root) {
        var nodes = (root || document).querySelectorAll('[data-v2-reveal]:not(.is-in)');
        if (reduce || !('IntersectionObserver' in window)) {
            nodes.forEach(function (n) { n.classList.add('is-in'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add('is-in');
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        nodes.forEach(function (n) { io.observe(n); });
    }

    // Pestañas: <div class="v2-tabs"> con botones data-filter y, en la misma sección,
    // un .v2-grid con tarjetas data-cat.
    function tabs() {
        document.querySelectorAll('.v2-tabs').forEach(function (bar) {
            var section = bar.closest('section') || document;
            var grid = section.querySelector('.v2-grid');
            if (!grid) return;
            var empty = section.querySelector('.v2-empty');
            var buttons = bar.querySelectorAll('[data-filter]');
            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    buttons.forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
                    btn.classList.add('is-active');
                    btn.setAttribute('aria-selected', 'true');
                    var f = btn.getAttribute('data-filter');
                    var shown = 0;
                    grid.querySelectorAll('[data-cat]').forEach(function (card) {
                        var on = f === 'all' || card.getAttribute('data-cat') === f;
                        card.classList.toggle('is-hidden', !on);
                        card.classList.remove('is-enter');
                        if (on) {
                            card.classList.add('is-in');
                            card.style.setProperty('--i', String(shown++ % 8));
                            void card.offsetWidth;
                            card.classList.add('is-enter');
                        }
                    });
                    if (empty) empty.hidden = shown > 0;
                });
            });
        });
    }

    function boot() { reveal(); tabs(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
    window.etvxV2 = { reveal: reveal };
})();
