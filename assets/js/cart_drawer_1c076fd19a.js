/**
 * Cart Side Drawer (Left Side Offcanvas) JavaScript Module
 * ETVX Store
 */

(function() {
    'use strict';

    const CART_KEY = 'etvx_cart';
    let returnFocus = null;
    let previousOverflow = '';
    let backgroundElements = [];

    function drawerFocusables(drawer) {
        return Array.from(drawer.querySelectorAll('a[href], button, input, select, textarea, [tabindex]'))
            .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length && !el.closest('[inert]'));
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
    }

    function restoreDrawerFocus() {
        const drawer = document.getElementById('cartDrawer');
        if (drawer && drawer.classList.contains('open')
            && (!drawer.contains(document.activeElement) || !document.activeElement.getClientRects().length)) {
            (drawerFocusables(drawer)[0] || drawer).focus();
        }
    }

    function getCart() {
        try {
            const items = JSON.parse(localStorage.getItem(CART_KEY));
            return Array.isArray(items) ? items.filter(item => item && Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0)
                .map(item => ({...item, id: Number(item.id)})) : [];
        } catch(e) {
            return [];
        }
    }

    function saveCart(items) {
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(items));
        } catch(e) {}
    }

    function openCartDrawer() {
        const drawer = document.getElementById('cartDrawer');
        const backdrop = document.getElementById('cartDrawerBackdrop');
        if (!drawer || drawer.classList.contains('open')) return;
        returnFocus = document.activeElement;
        previousOverflow = document.body.style.overflow;
        drawer.inert = false;
        drawer.removeAttribute('aria-hidden');
        drawer.classList.add('open');
        if (backdrop) backdrop.classList.add('active');
        document.body.style.overflow = 'hidden';
        renderCartDrawer();
        (drawerFocusables(drawer)[0] || drawer).focus();
        for (let branch = drawer; branch.parentElement; branch = branch.parentElement) {
            for (const sibling of branch.parentElement.children) {
                if (sibling === branch || sibling === backdrop || /^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName)) continue;
                backgroundElements.push([sibling, sibling.inert]);
                sibling.inert = true;
            }
            if (branch.parentElement === document.body) break;
        }
    }

    function closeCartDrawer() {
        const drawer = document.getElementById('cartDrawer');
        const backdrop = document.getElementById('cartDrawerBackdrop');
        if (!drawer || !drawer.classList.contains('open')) return;
        drawer.classList.remove('open');
        if (backdrop) backdrop.classList.remove('active');
        backgroundElements.forEach(([element, wasInert]) => { element.inert = wasInert; });
        backgroundElements = [];
        document.body.style.overflow = previousOverflow;
        if (returnFocus && returnFocus.isConnected) returnFocus.focus();
        else if (drawer.contains(document.activeElement)) document.activeElement.blur();
        drawer.inert = true;
        drawer.setAttribute('aria-hidden', 'true');
        returnFocus = null;
    }

    function toggleCartDrawer() {
        const drawer = document.getElementById('cartDrawer');
        if (drawer && drawer.classList.contains('open')) {
            closeCartDrawer();
        } else {
            openCartDrawer();
        }
    }

    function removeFromCartDrawer(id) {
        id = Number(id);
        let items = getCart();
        const removed = items.find(item => Number(item.id) === id);
        items = items.filter(item => Number(item.id) !== id);
        saveCart(items);
        if (removed && window.etvxNotify) {
            window.etvxNotify({ type: 'warn', title: 'Quitado del carrito', message: (removed.name || 'Recurso') + ' ya no está en tu carrito' });
        }
        renderCartDrawer();
        if (window.cartRefreshButtons) window.cartRefreshButtons();
    }

    function clearCartDrawer() {
        saveCart([]);
        renderCartDrawer();
        if (window.cartRefreshButtons) window.cartRefreshButtons();
    }

    function addToCartDrawer(product) {
        if (!product || !product.id) return;
        const id = Number(product.id);
        let items = getCart();
        const exists = items.some(item => Number(item.id) === id);

        if (!exists) {
            items.push({
                id: id,
                name: product.name || 'Recurso',
                price: Number(product.price || 0),
                image: product.image || ''
            });
            saveCart(items);
        }

        if (window.etvxNotify) {
            const name = product.name || 'Recurso';
            if (exists) {
                window.etvxNotify({ type: 'info', title: 'Ya está en tu carrito', message: name, image: product.image || '' });
            } else {
                const price = Number(product.price || 0);
                window.etvxNotify({ type: 'cart', title: 'Añadido al carrito', message: name + (price > 0 ? ' · $' + price.toFixed(2) : ' · Gratis'), image: product.image || '' });
            }
        }

        renderCartDrawer();
        if (window.cartRefreshButtons) window.cartRefreshButtons();
        openCartDrawer();
    }

    function proceedToCheckoutFromDrawer() {
        const items = getCart();
        if (!items.length) {
            closeCartDrawer();
            const isSubdir = window.location.pathname.includes('/client/') || window.location.pathname.includes('/admin/');
            window.location.href = isSubdir ? '../productos.html' : 'productos.html';
            return;
        }

        const ids = items.map(i => i.id).join(',');
        const isSubdir = window.location.pathname.includes('/client/');
        const targetUrl = isSubdir ? `purchase.html?ids=${ids}` : `client/purchase.html?ids=${ids}`;
        window.location.href = targetUrl;
    }

    function renderCartDrawer() {
        const drawerBody = document.getElementById('cartDrawerBody');
        const drawerFooter = document.getElementById('cartDrawerFooter');
        const countBadge = document.getElementById('cartDrawerCount');
        const subtotalEl = document.getElementById('cartDrawerSubtotal');
        const navBadge = document.getElementById('navCartBadge');
        const floatBadge = document.getElementById('cartFloatBadge');

        const items = getCart();
        const count = items.length;
        const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

        // Update badges
        if (countBadge) countBadge.textContent = `(${count})`;
        if (navBadge) {
            navBadge.textContent = count;
            navBadge.style.display = count > 0 ? 'flex' : 'none';
        }
        if (floatBadge) {
            floatBadge.textContent = count;
            floatBadge.classList.toggle('visible', count > 0);
        }

        if (!drawerBody) return;

        if (count === 0) {
            const isSubdir = window.location.pathname.includes('/client/') || window.location.pathname.includes('/admin/');
            const storeUrl = isSubdir ? '../productos.html' : 'productos.html';

            drawerBody.innerHTML = `
                <div class="cart-drawer-empty">
                    <div class="cart-drawer-empty-icon">
                        <iconify-icon icon="lucide:shopping-bag"></iconify-icon>
                    </div>
                    <div class="cart-drawer-empty-title">Tu carrito está vacío</div>
                    <div class="cart-drawer-empty-text">Explora nuestro catálogo para añadir los mejores sistemas, recursos y mapas para tu servidor de MTA:SA.</div>
                    <a href="${storeUrl}" class="cart-drawer-empty-btn" onclick="window.closeCartDrawer && window.closeCartDrawer()">
                        <iconify-icon icon="lucide:sparkles"></iconify-icon>
                        <span>Explorar Tienda</span>
                    </a>
                </div>
            `;
            if (drawerFooter) drawerFooter.style.display = 'none';
            restoreDrawerFocus();
            return;
        }

        if (drawerFooter) drawerFooter.style.display = 'block';
        if (subtotalEl) subtotalEl.textContent = '$' + subtotal.toFixed(2);

        let html = '';
        items.forEach(item => {
            const price = Number(item.price || 0);
            const isFree = price <= 0;
            const priceText = isFree ? 'GRATIS' : '$' + price.toFixed(2);
            const placeholder = 'https://via.placeholder.com/110x80/111315/32d92e?text=+';
            const candidate = String(item.image || '');
            const imgUrl = escapeHtml(candidate || placeholder);

            html += `
                <div class="cart-drawer-item">
                    <img src="${imgUrl}" alt="${escapeHtml(item.name)}" class="cart-drawer-item-img" onerror="this.onerror=null;this.src='${placeholder}'">
                    <div class="cart-drawer-item-info">
                        <div class="cart-drawer-item-name">${escapeHtml(item.name)}</div>
                        <div class="cart-drawer-item-price ${isFree ? 'free' : ''}">${priceText}</div>
                    </div>
                    <button type="button" class="cart-drawer-item-remove" onclick="window.removeFromCartDrawer(${item.id})" title="Quitar">
                        <iconify-icon icon="lucide:trash-2"></iconify-icon>
                    </button>
                </div>
            `;
        });

        drawerBody.innerHTML = html;
        restoreDrawerFocus();
    }

    // Export global functions
    window.openCartDrawer = openCartDrawer;
    window.closeCartDrawer = closeCartDrawer;
    window.toggleCartDrawer = toggleCartDrawer;
    window.removeFromCartDrawer = removeFromCartDrawer;
    window.clearCartDrawer = clearCartDrawer;
    window.addToCartDrawer = addToCartDrawer;
    window.proceedToCheckoutFromDrawer = proceedToCheckoutFromDrawer;
    window.renderCartDrawer = renderCartDrawer;

    // Attach click events on DOMReady
    document.addEventListener('DOMContentLoaded', () => {
        renderCartDrawer();

        // Bind float cart button if present
        const floatBtn = document.getElementById('cartFloatBtn');
        if (floatBtn) {
            floatBtn.addEventListener('click', (e) => {
                e.preventDefault();
                openCartDrawer();
            });
        }

        // Close on ESC key
        document.addEventListener('keydown', (e) => {
            const drawer = document.getElementById('cartDrawer');
            if (!drawer || !drawer.classList.contains('open')) return;
            if (e.key === 'Escape') {
                e.preventDefault();
                closeCartDrawer();
            } else if (e.key === 'Tab') {
                const controls = drawerFocusables(drawer);
                const first = controls[0] || drawer;
                const last = controls[controls.length - 1] || drawer;
                if (e.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
                    e.preventDefault(); last.focus();
                } else if (!e.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
                    e.preventDefault(); first.focus();
                }
            }
        });
        document.addEventListener('focusin', () => {
            const drawer = document.getElementById('cartDrawer');
            if (drawer && drawer.classList.contains('open') && !drawer.contains(document.activeElement)) {
                (drawerFocusables(drawer)[0] || drawer).focus();
            }
        });
    });

})();
