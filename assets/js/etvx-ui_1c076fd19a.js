/* Etvx UI · animaciones al hacer scroll, contadores y Etvx Notify */
(function () {
    'use strict';
    if (window.etvxNotify) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ------------------------------------------------------ Etvx Notify */
    var ICONS = {
        ok: '<path d="m5 12 5 5 9-10"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
        warn: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>',
        err: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
        cart: '<path d="M6 7h13l-1.5 9h-10z"/><path d="M6 7 5 3H2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>'
    };
    var TYPES = { ok: 'ok', success: 'ok', info: 'info', warn: 'warn', warning: 'warn', err: 'err', error: 'err', danger: 'err', cart: 'cart' };
    var stack = null;

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function getStack() {
        if (stack && document.body.contains(stack)) return stack;
        stack = el('div', 'ex-nts');
        stack.setAttribute('aria-live', 'polite');
        stack.setAttribute('aria-atomic', 'false');
        document.body.appendChild(stack);
        return stack;
    }

    function dismiss(node) {
        if (!node || node.classList.contains('is-out')) return;
        node.classList.add('is-out');
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, reduce ? 0 : 300);
    }

    function notify(opts, title, message, image) {
        if (typeof opts === 'string') opts = { type: opts, title: title, message: message, image: image };
        opts = opts || {};
        var type = TYPES[opts.type] || 'info';
        var duration = Number(opts.duration) > 0 ? Number(opts.duration) : (type === 'err' ? 6000 : 4200);
        var box = getStack();
        var node = el('div', 'ex-nt is-' + type);
        node.setAttribute('role', type === 'err' ? 'alert' : 'status');
        node.style.setProperty('--ex-nt-dur', duration + 'ms');

        if (opts.image) {
            var img = el('img', 'ex-nt-img');
            img.src = opts.image; img.alt = '';
            img.onerror = function () { img.remove(); };
            node.appendChild(img);
            node.appendChild(el('i', 'ex-nt-bar'));
        } else {
            // El anillo alrededor del icono marca el tiempo que queda.
            var ic = el('span', 'ex-nt-ic');
            ic.innerHTML = '<svg class="ex-nt-ring" viewBox="0 0 40 40" aria-hidden="true"><circle class="t" cx="20" cy="20" r="18"/><circle class="p" cx="20" cy="20" r="18"/></svg>' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[type] + '</svg>';
            node.appendChild(ic);
        }

        var body = el('div', 'ex-nt-b');
        var head = el('div', 'ex-nt-h');
        var heading = el('b', '', opts.title || (type === 'err' ? 'Algo salió mal' : 'Listo'));
        heading.title = heading.textContent;
        head.appendChild(heading);
        head.appendChild(el('time', '', 'ahora'));
        body.appendChild(head);
        if (opts.message) body.appendChild(el('p', '', String(opts.message)));
        node.appendChild(body);

        var close = el('button', 'ex-nt-x');
        close.type = 'button';
        close.setAttribute('aria-label', 'Cerrar aviso');
        close.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
        close.addEventListener('click', function () { dismiss(node); });
        node.appendChild(close);

        box.insertBefore(node, box.firstChild);
        // El límite debe reducir la pila de forma síncrona.
        while (box.children.length > 4) box.removeChild(box.lastChild);

        var remaining = duration, started = Date.now(), timer = setTimeout(function () { dismiss(node); }, remaining);
        node.addEventListener('mouseenter', function () { clearTimeout(timer); remaining -= Date.now() - started; });
        node.addEventListener('mouseleave', function () { started = Date.now(); timer = setTimeout(function () { dismiss(node); }, Math.max(800, remaining)); });
        return node;
    }

    ['ok', 'info', 'warn', 'err', 'cart'].forEach(function (t) {
        notify[t] = function (title, message, image) { return notify({ type: t, title: title, message: message, image: image }); };
    });
    notify.success = notify.ok; notify.error = notify.err; notify.warning = notify.warn;
    window.etvxNotify = notify;

    /* ------------------------------------- reveal al hacer scroll */
    function setupReveal(root) {
        var nodes = (root || document).querySelectorAll('[data-ex-reveal]:not(.is-in)');
        if (!nodes.length) return;
        // escalonado automático entre hermanos con data-ex-stagger en el padre
        (root || document).querySelectorAll('[data-ex-stagger]').forEach(function (parent) {
            var i = 0;
            Array.prototype.forEach.call(parent.children, function (child) {
                if (child.hasAttribute('data-ex-reveal') && !child.style.getPropertyValue('--ex-i')) child.style.setProperty('--ex-i', String(i++ % 8));
            });
        });
        if (reduce || !('IntersectionObserver' in window)) {
            nodes.forEach(function (n) { n.classList.add('is-in'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
        nodes.forEach(function (n) { io.observe(n); });
    }

    /* -------------------------------------------------- contadores */
    function formatNumber(value, decimals) {
        return value.toLocaleString('es-DO', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
    // Los contadores arrancan cuando entran en pantalla. Se comprueba con getBoundingClientRect
    // (al cargar, al hacer scroll y al redimensionar) para no depender del primer aviso del observer.
    var pendingCounters = [];
    var counterCheckQueued = false;
    function runCounter(c) {
        var n = c.n, t0 = performance.now(), dur = 1600;
        (function tick() {
            var p = Math.min(1, Math.max(0, (performance.now() - t0) / dur)), eased = 1 - Math.pow(1 - p, 3);
            n.textContent = c.prefix + formatNumber(c.target * eased, c.decimals) + c.suffix;
            if (p < 1) requestAnimationFrame(tick); else n.textContent = c.finalText;
        })();
        // red de seguridad por si requestAnimationFrame se pausa (pestaña oculta)
        setTimeout(function () { n.textContent = c.finalText; }, dur + 400);
    }
    function checkCounters() {
        counterCheckQueued = false;
        var vh = window.innerHeight || document.documentElement.clientHeight;
        pendingCounters = pendingCounters.filter(function (c) {
            if (!c.n.isConnected) return false;
            var r = c.n.getBoundingClientRect();
            if (r.bottom > 0 && r.top < vh * 0.95 && (r.width || r.height)) { runCounter(c); return false; }
            return true;
        });
    }
    function queueCounterCheck() {
        if (counterCheckQueued || !pendingCounters.length) return;
        counterCheckQueued = true;
        requestAnimationFrame(checkCounters);
        setTimeout(function () { if (counterCheckQueued) checkCounters(); }, 120);
    }
    function setupCounters(root) {
        var nodes = (root || document).querySelectorAll('[data-ex-count]:not([data-ex-counted])');
        nodes.forEach(function (n) {
            n.setAttribute('data-ex-counted', '1');
            var target = parseFloat(n.getAttribute('data-ex-count'));
            if (!isFinite(target)) return;
            var decimals = parseInt(n.getAttribute('data-ex-decimals') || '0', 10);
            var prefix = n.getAttribute('data-ex-prefix') || '';
            var suffix = n.getAttribute('data-ex-suffix') || '';
            var finalText = prefix + formatNumber(target, decimals) + suffix;
            if (reduce) { n.textContent = finalText; return; }
            n.textContent = prefix + formatNumber(0, decimals) + suffix;
            pendingCounters.push({ n: n, target: target, decimals: decimals, prefix: prefix, suffix: suffix, finalText: finalText });
        });
        queueCounterCheck();
    }
    window.addEventListener('scroll', queueCounterCheck, { passive: true });
    window.addEventListener('resize', queueCounterCheck);
    window.addEventListener('load', queueCounterCheck);

    function refresh(root) { setupReveal(root); setupCounters(root); }
    window.etvxUI = { refresh: refresh, notify: notify };

    function boot() {
        refresh(document);
        // avisos que deja el servidor (showAlert de PHP) o la página antes de cargar
        var queued = window.__etvxNotifyQueue || [];
        queued.forEach(function (q) { notify(q); });
        window.__etvxNotifyQueue = { push: function (q) { notify(q); } };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
