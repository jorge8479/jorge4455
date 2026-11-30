/* Etvx Store · portada: carrusel con pestañas, carrito, cupón flotante y subir arriba */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';
    var notify = function (o) { if (window.etvxNotify) window.etvxNotify(o); };

    /* ---------------------------------------------- carrusel de productos */
    var car = document.querySelector('.hx-car');
    if (car) {
        var track = car.querySelector('.hx-track');
        var vp = car.querySelector('.hx-vp');
        var prev = car.querySelector('.hx-arr.is-l');
        var next = car.querySelector('.hx-arr.is-r');
        var dotsBox = document.querySelector('.hx-dots');
        var empty = car.querySelector('.hx-empty');
        var cards = Array.prototype.slice.call(track.querySelectorAll('.hx-card'));
        var page = 0;

        var visible = function () { return cards.filter(function (c) { return !c.classList.contains('is-hidden'); }); };
        var perView = function () {
            var first = visible()[0];
            if (!first) return 1;
            var gap = parseFloat(getComputedStyle(track).columnGap) || 20;
            return Math.max(1, Math.round((vp.clientWidth + gap) / (first.offsetWidth + gap)));
        };
        var pages = function () { return Math.max(1, Math.ceil(visible().length / perView())); };

        var render = function () {
            var total = pages();
            page = Math.min(page, total - 1);
            var first = visible()[0];
            var step = first ? first.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 20) : 0;
            var maxShift = Math.max(0, visible().length - perView());
            var shift = Math.min(page * perView(), maxShift) * step;
            track.style.transform = 'translateX(' + (-shift) + 'px)';
            if (prev) prev.disabled = page === 0;
            if (next) next.disabled = page >= total - 1;
            if (dotsBox) {
                dotsBox.innerHTML = '';
                if (total > 1) {
                    for (var i = 0; i < total; i++) {
                        var d = document.createElement('i');
                        if (i === page) d.className = 'is-on';
                        d.addEventListener('click', (function (n) { return function () { page = n; render(); }; })(i));
                        dotsBox.appendChild(d);
                    }
                }
            }
        };

        if (prev) prev.addEventListener('click', function () { page = Math.max(0, page - 1); render(); });
        if (next) next.addEventListener('click', function () { page = Math.min(pages() - 1, page + 1); render(); });

        // deslizar con el dedo
        var x0 = null;
        vp.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
        vp.addEventListener('touchend', function (e) {
            if (x0 === null) return;
            var dx = e.changedTouches[0].clientX - x0; x0 = null;
            if (Math.abs(dx) < 40) return;
            page = dx < 0 ? Math.min(pages() - 1, page + 1) : Math.max(0, page - 1);
            render();
        });

        document.querySelectorAll('.hx-tabs .ex-tab').forEach(function (tab, _, all) {
            tab.addEventListener('click', function () {
                all.forEach(function (t) { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
                tab.classList.add('is-active'); tab.setAttribute('aria-selected', 'true');
                var f = tab.getAttribute('data-filter');
                var n = 0;
                cards.forEach(function (c) {
                    var show = f === 'all' || c.getAttribute('data-cat') === f;
                    c.classList.toggle('is-hidden', !show);
                    c.classList.remove('is-enter');
                    if (show) { c.style.setProperty('--ex-i', String(n++ % 8)); void c.offsetWidth; c.classList.add('is-enter'); }
                });
                if (empty) empty.hidden = n > 0;
                page = 0;
                render();
            });
        });

        var rt;
        window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(render, 120); });
        render();
    }

    /* --------------------------------------------- añadir al carrito */
    document.querySelectorAll('.hx-add').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var product;
            try { product = JSON.parse(btn.getAttribute('data-product') || '{}'); } catch (e) { product = null; }
            if (!product || !product.id) return;
            if (window.addToCartDrawer) {
                window.addToCartDrawer(product);
            } else {
                notify({ type: 'err', title: 'No se pudo añadir', message: 'Recarga la página e inténtalo otra vez.' });
            }
        });
    });

    /* ------------------------------------------------- cupón flotante */
    var promo = document.getElementById('hxPromo');
    if (promo) {
        var key = 'etvx_promo_closed_' + (promo.querySelector('[data-coupon]') || {}).getAttribute('data-coupon');
        var closed = false;
        try { closed = sessionStorage.getItem(key) === '1'; } catch (e) {}
        if (!closed) {
            setTimeout(function () { promo.hidden = false; document.body.classList.add('has-promo'); }, 1800);
        }
        promo.querySelector('.hx-promo-x').addEventListener('click', function () {
            promo.classList.add('is-out');
            document.body.classList.remove('has-promo');
            setTimeout(function () { promo.hidden = true; }, 350);
            try { sessionStorage.setItem(key, '1'); } catch (e) {}
        });
    }
    document.querySelectorAll('.coupon-copy-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var code = btn.getAttribute('data-coupon') || '';
            var done = function () {
                notify({ type: 'ok', title: 'Código copiado', message: code + ' listo para usar en el checkout' });
                var label = btn.querySelector('span');
                if (label) { label.textContent = 'Copiado'; setTimeout(function () { label.textContent = 'Copiar código'; }, 1800); }
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(done, function () { notify({ type: 'info', title: 'Tu código', message: code }); });
            } else {
                notify({ type: 'info', title: 'Tu código', message: code });
            }
        });
    });

    /* --------------------------------------------------- anclas suaves */
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var href = a.getAttribute('href');
            if (!href || href === '#') return;
            var target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - 80, behavior: 'smooth' });
        });
    });

    /* ------------------------------------------------------ subir arriba */
    var topBtn = document.getElementById('scrollTopBtn');
    if (topBtn) {
        var check = function () { topBtn.classList.toggle('show', window.scrollY > 500); };
        window.addEventListener('scroll', check, { passive: true });
        check();
        topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
});
