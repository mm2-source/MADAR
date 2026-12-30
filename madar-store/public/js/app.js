import { api } from './api.js';
import {
  closeCartDrawer,
  closeMobileNav,
  closeSearchModal,
  openCartDrawer,
  renderCartDrawer,
  renderFooter,
  renderHeader,
  updateCartBadge,
} from './components.js';
import { loadPayPalSdkIfConfigured } from './paypal.js';
import {
  renderAboutPage,
  renderCartPage,
  renderCheckoutPage,
  renderHomePage,
  renderOrderDetailPage,
  renderOrdersPage,
  renderProductPage,
  renderShopPage,
  renderWishlistPage,
} from './pages.js';
import {
  addToCart,
  showToast,
  state,
  subscribe,
  toggleWishlist,
} from './state.js';

const appEl = document.getElementById('app');

export function navigate(path, replace = false) {
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  renderRoute();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function renderRoute() {
  const url = new URL(window.location.href);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  renderHeader(path);

  if (path === '/') {
    renderHomePage(appEl);
  } else if (path === '/shop') {
    await renderShopPage(appEl, url.searchParams);
  } else if (path.startsWith('/product/')) {
    const slug = decodeURIComponent(path.slice('/product/'.length));
    await renderProductPage(appEl, slug, navigate);
  } else if (path === '/cart') {
    await renderCartPage(appEl);
  } else if (path === '/checkout') {
    await renderCheckoutPage(appEl, navigate);
  } else if (path === '/orders') {
    await renderOrdersPage(appEl);
  } else if (path.startsWith('/orders/')) {
    const orderNumber = decodeURIComponent(path.slice('/orders/'.length));
    await renderOrderDetailPage(appEl, orderNumber);
  } else if (path === '/wishlist') {
    renderWishlistPage(appEl);
  } else if (path === '/about') {
    renderAboutPage(appEl);
  } else {
    appEl.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          <h3>الصفحة غير موجودة</h3>
          <p>يمكنك العودة للصفحة الرئيسية أو تصفح المتجر.</p>
          <a href="/" data-link class="btn btn-primary">العودة للرئيسية</a>
        </div>
      </div>
    `;
  }
}

function bindGlobalListeners() {
  // SPA link interception
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-link]');
    if (link) {
      const href = link.getAttribute('href');
      if (href && href.startsWith('/') && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        navigate(href);
      }
      return;
    }

    // Copy promo code from announcement bar
    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const code = copyBtn.dataset.copyCode;
      navigator.clipboard?.writeText(code).catch(() => {});
      showToast(`تم نسخ كود الخصم: ${code}`, 'success');
      return;
    }

    // Quick add to cart from any product card
    const quickAddBtn = e.target.closest('[data-quick-add]');
    if (quickAddBtn) {
      const product = state.products.find((p) => p.id === quickAddBtn.dataset.quickAdd);
      if (product && addToCart(product, null, 1)) {
        openCartDrawer();
      }
      return;
    }

    // Wishlist toggle from any product card
    const wishBtn = e.target.closest('[data-wishlist-toggle]');
    if (wishBtn) {
      const id = wishBtn.dataset.wishlistToggle;
      toggleWishlist(id, wishBtn.dataset.productName || 'المنتج');
      // Refresh wishlist button icons in place without losing scroll
      const isNow = state.wishlist.includes(id);
      document.querySelectorAll(`[data-wishlist-toggle="${id}"]`).forEach((b) => {
        b.classList.toggle('active', isNow);
      });
      renderHeader(window.location.pathname.replace(/\/+$/, '') || '/');
      if (window.location.pathname === '/wishlist') {
        renderWishlistPage(appEl);
      } else {
        // Re-render icon inside clicked button
        const svg = wishBtn.querySelector('svg');
        if (svg) {
          svg.innerHTML = isNow
            ? '<path fill="currentColor" stroke="none" d="M12 21s-7.4-4.7-9.5-9.5A5.4 5.4 0 0 1 12 7.8a5.4 5.4 0 0 1 9.5 3.7C19.4 16.3 12 21 12 21Z"/>'
            : '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z"/>';
        }
      }
    }
  });

  // Backdrops close drawers/modals
  document.getElementById('cart-drawer-backdrop')?.addEventListener('click', closeCartDrawer);
  document.getElementById('mobile-nav-backdrop')?.addEventListener('click', closeMobileNav);
  document.getElementById('search-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'search-modal') closeSearchModal();
  });

  // Escape closes overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCartDrawer();
      closeMobileNav();
      closeSearchModal();
    }
  });

  // Header subtle shadow on scroll
  window.addEventListener('scroll', () => {
    const header = document.getElementById('site-header');
    if (header) header.classList.toggle('scrolled', window.scrollY > 12);
  });

  // Browser back/forward
  window.addEventListener('popstate', renderRoute);

  // Sync cart badge & drawer on state updates
  subscribe((event) => {
    updateCartBadge(event === 'cart-add');
    if (document.getElementById('cart-drawer')?.classList.contains('open')) {
      renderCartDrawer();
    }
  });
}

async function bootstrap() {
  bindGlobalListeners();
  renderFooter();
  renderHeader(window.location.pathname);

  try {
    const [cfg, catalog] = await Promise.all([api.getConfig(), api.getProducts()]);
    state.config = cfg;
    state.products = catalog.products || [];
    state.categories = catalog.categories || [];
    loadPayPalSdkIfConfigured();
  } catch (err) {
    console.error('[bootstrap]', err);
    showToast('تعذر الاتصال بالخادم، يرجى التأكد من تشغيل التطبيق.', 'error');
  }

  await renderRoute();
}

bootstrap();
