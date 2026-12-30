import { icon } from './icons.js';
import {
  escapeHtml,
  formatMoney,
  getCartCount,
  getCartSubtotal,
  isWishlisted,
  ORDER_STATUS_META,
  removeFromCart,
  state,
  updateCartQty,
} from './state.js';

export function renderStars(rating = 5) {
  const full = Math.round(Number(rating) || 0);
  let html = `<span class="review-stars" aria-label="التقييم ${rating} من 5">`;
  for (let i = 1; i <= 5; i += 1) {
    html += `<span class="icon icon-sm" style="color:${i <= full ? '#D48A3B' : '#DDD6C9'};"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5Z"/></svg></span>`;
  }
  html += '</span>';
  return html;
}

export function renderHeader(currentPath = '/') {
  const header = document.getElementById('site-header');
  if (!header) return;

  const count = getCartCount();
  const navItems = [
    { href: '/', label: 'الرئيسية' },
    { href: '/shop', label: 'المتجر' },
    { href: '/orders', label: 'الطلبات' },
    { href: '/about', label: 'عن مَدَار' },
  ];

  const isActive = (href) => {
    if (href === '/') return currentPath === '/';
    return currentPath.startsWith(href);
  };

  header.innerHTML = `
    <div class="container header-inner">
      <div style="display:flex;align-items:center;gap:0.65rem;">
        <button type="button" class="icon-btn mobile-menu-btn" id="open-mobile-nav-btn" aria-label="فتح القائمة">
          ${icon('menu')}
        </button>
        <a href="/" data-link class="brand-logo" aria-label="مَدَار - الصفحة الرئيسية">
          <span class="brand-mark">${icon('logo')}</span>
          <span>
            مَدَار
            <span class="brand-sub">MADAR</span>
          </span>
        </a>
      </div>

      <nav class="main-nav" aria-label="التنقل الرئيسي">
        ${navItems
          .map(
            (item) =>
              `<a href="${item.href}" data-link class="nav-link ${isActive(item.href) ? 'active' : ''}">${item.label}</a>`
          )
          .join('')}
      </nav>

      <div class="header-actions">
        <button type="button" class="icon-btn" id="open-search-btn" aria-label="بحث في المنتجات">
          ${icon('search')}
        </button>
        <a href="/wishlist" data-link class="icon-btn" aria-label="قائمة المفضلة">
          ${icon('heart')}
          ${state.wishlist.length > 0 ? `<span class="cart-badge" style="background:var(--accent);">${state.wishlist.length}</span>` : ''}
        </a>
        <button type="button" class="icon-btn" id="open-cart-btn" aria-label="فتح سلة المشتريات">
          ${icon('bag')}
          <span id="header-cart-badge" class="cart-badge ${count === 0 ? 'empty' : ''}">${count}</span>
        </button>
      </div>
    </div>
  `;

  header.querySelector('#open-cart-btn')?.addEventListener('click', openCartDrawer);
  header.querySelector('#open-search-btn')?.addEventListener('click', openSearchModal);
  header.querySelector('#open-mobile-nav-btn')?.addEventListener('click', () => openMobileNav(currentPath));
}

export function updateCartBadge(bump = false) {
  const badge = document.getElementById('header-cart-badge');
  if (!badge) return;
  const count = getCartCount();
  badge.textContent = String(count);
  badge.classList.toggle('empty', count === 0);
  if (bump && count > 0) {
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
  }
}

export function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="/" data-link class="footer-brand">
            <span class="brand-mark" style="background:rgba(255,255,255,0.14);">${icon('logo')}</span>
            مَدَار
          </a>
          <p class="footer-desc">
            نختار ونصمم منتجات مادية تدوم طويلاً لتجعل تفاصيل يومك أكثر هدوءًا وجودة — من الصوتيات والإضاءة إلى أدوات القهوة وحقائب التنقل.
          </p>
        </div>

        <div class="footer-col">
          <h4>تسوّق</h4>
          <ul>
            <li><a href="/shop" data-link>جميع المنتجات</a></li>
            <li><a href="/shop?category=audio" data-link>الصوتيات</a></li>
            <li><a href="/shop?category=lighting" data-link>الإضاءة والمكتب</a></li>
            <li><a href="/shop?category=coffee" data-link>القهوة والمنزل</a></li>
            <li><a href="/shop?category=carry" data-link>الحقائب والإكسسوارات</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>خدمة العملاء</h4>
          <ul>
            <li><a href="/orders" data-link>تتبع الطلبات</a></li>
            <li><a href="/cart" data-link>سلة المشتريات</a></li>
            <li><a href="/wishlist" data-link>قائمة المفضلة</a></li>
            <li><a href="/about" data-link>الأسئلة الشائعة والتواصل</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>تواصل معنا</h4>
          <ul>
            <li style="display:flex;align-items:center;gap:0.5rem;font-size:0.88rem;color:rgba(250,248,244,0.72);">
              ${icon('mail', 'icon-sm')} <span dir="ltr">hello@madarstore.example</span>
            </li>
            <li style="display:flex;align-items:center;gap:0.5rem;font-size:0.88rem;color:rgba(250,248,244,0.72);">
              ${icon('phone', 'icon-sm')} <span dir="ltr">+20 2 5550 1420</span>
            </li>
            <li style="display:flex;align-items:center;gap:0.5rem;font-size:0.88rem;color:rgba(250,248,244,0.72);">
              ${icon('mapPin', 'icon-sm')} القاهرة · الرياض · دبي
            </li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} متجر مَدَار (MADAR). جميع الحقوق محفوظة.</span>
        <div class="payment-pills">
          <span class="payment-pill">PayPal Checkout Ready</span>
          <span class="payment-pill">الدفع عند الاستلام</span>
          <span class="payment-pill">SSL Secure</span>
        </div>
      </div>
    </div>
  `;
}

export function renderProductCard(product) {
  const wishlisted = isWishlisted(product.id);
  const badgeClass =
    product.badge === 'عرض خاص' || String(product.badge || '').includes('وفر')
      ? 'badge-clay'
      : 'badge-accent';

  return `
    <article class="product-card" data-product-card="${escapeHtml(product.id)}">
      <div class="product-media">
        ${product.badge ? `<span class="badge ${badgeClass} product-badge-pos">${escapeHtml(product.badge)}</span>` : ''}
        <button
          type="button"
          class="product-wishlist-btn ${wishlisted ? 'active' : ''}"
          data-wishlist-toggle="${escapeHtml(product.id)}"
          data-product-name="${escapeHtml(product.shortName || product.name)}"
          aria-label="${wishlisted ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}"
        >
          ${icon(wishlisted ? 'heartFilled' : 'heart', 'icon-sm')}
        </button>
        <a href="/product/${escapeHtml(product.slug)}" data-link style="display:block;width:100%;height:100%;">
          <img src="${escapeHtml(product.images[0])}" alt="${escapeHtml(product.name)}" />
        </a>
      </div>

      <div class="product-info">
        <div class="product-meta">
          <span>${escapeHtml(product.categoryLabel)}</span>
          <span class="rating-inline">
            <span class="icon icon-sm star-fill">${icon('star').replace('<span class="icon " aria-hidden="true">', '').replace('</span>', '')}</span>
            <span class="num">${product.rating}</span>
          </span>
        </div>

        <a href="/product/${escapeHtml(product.slug)}" data-link class="product-title">
          ${escapeHtml(product.name)}
        </a>

        <p class="product-desc">${escapeHtml(product.shortDescription)}</p>

        <div class="product-footer">
          <div class="price-group">
            <span class="price price-now">${formatMoney(product.price)}</span>
            ${product.compareAtPrice ? `<span class="price price-old">${formatMoney(product.compareAtPrice)}</span>` : ''}
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-quick-add="${escapeHtml(product.id)}"
            ${product.stock < 1 ? 'disabled' : ''}
          >
            ${product.stock < 1 ? 'نفد المخزون' : `${icon('plus', 'icon-sm')} أضف`}
          </button>
        </div>
      </div>
    </article>
  `;
}

export function renderCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (!drawer) return;

  const subtotal = getCartSubtotal();
  const count = getCartCount();
  const threshold = state.config.shipping.freeThreshold || 100;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100));

  drawer.innerHTML = `
    <div class="drawer-header">
      <h2>
        ${icon('bag')}
        سلة المشتريات
        <span class="badge badge-soft num">${count}</span>
      </h2>
      <button type="button" class="icon-btn" id="close-cart-btn" aria-label="إغلاق السلة">
        ${icon('close')}
      </button>
    </div>

    ${
      state.cart.length > 0
        ? `
      <div class="shipping-progress">
        ${
          remaining > 0
            ? `أضف منتجات بقيمة <strong class="price">${formatMoney(remaining)}</strong> للحصول على شحن قياسي مجاني!`
            : `رائع! طلبك مؤهّل للحصول على <strong>شحن قياسي مجاني</strong>.`
        }
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
      </div>
    `
        : ''
    }

    <div class="drawer-body">
      ${
        state.cart.length === 0
          ? `
        <div class="empty-state" style="padding-block:3.5rem;">
          <div class="empty-state-icon">${icon('bag', 'icon-lg')}</div>
          <h3>سلتك فارغة حاليًا</h3>
          <p>استكشف مجموعتنا المنتقاة من المنتجات المادية العصرية وأضف ما يناسبك.</p>
          <a href="/shop" data-link class="btn btn-primary" id="drawer-browse-btn">تسوّق الآن</a>
        </div>
      `
          : state.cart
              .map(
                (item) => `
        <div class="cart-line">
          <a href="/product/${escapeHtml(item.slug)}" data-link class="cart-line-img">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
          </a>
          <div>
            <a href="/product/${escapeHtml(item.slug)}" data-link class="cart-line-title">${escapeHtml(item.name)}</a>
            <div class="cart-line-variant">${escapeHtml(item.variantLabel)}</div>
            <div class="cart-line-actions">
              <div class="qty-mini">
                <button type="button" data-cart-dec="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}" aria-label="تقليل الكمية">${icon('minus', 'icon-sm')}</button>
                <span class="num">${item.quantity}</span>
                <button type="button" data-cart-inc="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}" aria-label="زيادة الكمية">${icon('plus', 'icon-sm')}</button>
              </div>
              <div style="display:flex;align-items:center;gap:0.65rem;">
                <strong class="price">${formatMoney(item.unitPrice * item.quantity)}</strong>
                <button type="button" class="remove-btn" data-cart-remove="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}" aria-label="حذف المنتج">
                  ${icon('trash', 'icon-sm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      `
              )
              .join('')
      }
    </div>

    ${
      state.cart.length > 0
        ? `
      <div class="drawer-footer">
        <div class="summary-row">
          <span>المجموع الفرعي</span>
          <strong class="price">${formatMoney(subtotal)}</strong>
        </div>
        <div class="summary-row" style="font-size:0.84rem;">
          <span>الشحن القياسي</span>
          <span>${remaining === 0 ? '<strong style="color:var(--success);">مجاني</strong>' : formatMoney(state.config.shipping.standardFee)}</span>
        </div>
        <a href="/checkout" data-link class="btn btn-primary btn-lg btn-block" id="drawer-checkout-btn">
          إتمام الطلب
          ${icon('arrowLeft', 'icon-sm')}
        </a>
        <a href="/cart" data-link class="btn btn-secondary btn-block" id="drawer-full-cart-btn">
          عرض السلة وتطبيق كوبون الخصم
        </a>
      </div>
    `
        : ''
    }
  `;

  drawer.querySelector('#close-cart-btn')?.addEventListener('click', closeCartDrawer);
  drawer.querySelector('#drawer-browse-btn')?.addEventListener('click', closeCartDrawer);
  drawer.querySelector('#drawer-checkout-btn')?.addEventListener('click', closeCartDrawer);
  drawer.querySelector('#drawer-full-cart-btn')?.addEventListener('click', closeCartDrawer);

  drawer.querySelectorAll('[data-cart-inc]').forEach((btn) => {
    btn.addEventListener('click', () =>
      updateCartQty(btn.dataset.cartInc, btn.dataset.variant, 1)
    );
  });
  drawer.querySelectorAll('[data-cart-dec]').forEach((btn) => {
    btn.addEventListener('click', () =>
      updateCartQty(btn.dataset.cartDec, btn.dataset.variant, -1)
    );
  });
  drawer.querySelectorAll('[data-cart-remove]').forEach((btn) => {
    btn.addEventListener('click', () =>
      removeFromCart(btn.dataset.cartRemove, btn.dataset.variant)
    );
  });
}

export function openCartDrawer() {
  renderCartDrawer();
  document.getElementById('cart-drawer')?.classList.add('open');
  document.getElementById('cart-drawer')?.setAttribute('aria-hidden', 'false');
  document.getElementById('cart-drawer-backdrop')?.classList.add('open');
  document.body.classList.add('no-scroll');
}

export function closeCartDrawer() {
  document.getElementById('cart-drawer')?.classList.remove('open');
  document.getElementById('cart-drawer')?.setAttribute('aria-hidden', 'true');
  document.getElementById('cart-drawer-backdrop')?.classList.remove('open');
  document.body.classList.remove('no-scroll');
}

export function openMobileNav(currentPath = '/') {
  const nav = document.getElementById('mobile-nav');
  if (!nav) return;

  const links = [
    { href: '/', label: 'الرئيسية' },
    { href: '/shop', label: 'المتجر الكامل' },
    { href: '/cart', label: 'سلة المشتريات' },
    { href: '/wishlist', label: 'قائمة المفضلة' },
    { href: '/orders', label: 'تتبع وإدارة الطلبات' },
    { href: '/about', label: 'عن مَدَار والتواصل' },
  ];

  nav.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:0.75rem;border-bottom:1px solid var(--border-light);">
      <span class="brand-logo"><span class="brand-mark">${icon('logo')}</span> مَدَار</span>
      <button type="button" class="icon-btn" id="close-mobile-nav-btn" aria-label="إغلاق القائمة">${icon('close')}</button>
    </div>
    <nav class="mobile-nav-links">
      ${links
        .map(
          (l) =>
            `<a href="${l.href}" data-link class="${currentPath === l.href ? 'active' : ''}">${l.label}</a>`
        )
        .join('')}
    </nav>
    <div style="margin-top:auto;padding-top:1rem;border-top:1px solid var(--border-light);font-size:0.84rem;color:var(--ink-muted);">
      شحن مجاني للطلبات فوق 100$ · دفع آمن عبر PayPal أو عند الاستلام.
    </div>
  `;

  nav.querySelector('#close-mobile-nav-btn')?.addEventListener('click', closeMobileNav);
  nav.querySelectorAll('a[data-link]').forEach((a) => a.addEventListener('click', closeMobileNav));

  nav.classList.add('open');
  nav.setAttribute('aria-hidden', 'false');
  document.getElementById('mobile-nav-backdrop')?.classList.add('open');
  document.body.classList.add('no-scroll');
}

export function closeMobileNav() {
  document.getElementById('mobile-nav')?.classList.remove('open');
  document.getElementById('mobile-nav')?.setAttribute('aria-hidden', 'true');
  document.getElementById('mobile-nav-backdrop')?.classList.remove('open');
  document.body.classList.remove('no-scroll');
}

export function openSearchModal() {
  const modal = document.getElementById('search-modal');
  if (!modal) return;

  const renderResults = (query = '') => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? state.products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q)
        )
      : state.products.slice(0, 5);

    const listEl = modal.querySelector('#search-results-container');
    if (!listEl) return;

    if (matches.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="padding:1.75rem 0;"><p>لا توجد منتجات مطابقة لعبارة "${escapeHtml(query)}"</p></div>`;
      return;
    }

    listEl.innerHTML = matches
      .map(
        (p) => `
      <a href="/product/${escapeHtml(p.slug)}" data-link class="search-result-item">
        <img src="${escapeHtml(p.images[0])}" alt="${escapeHtml(p.name)}" />
        <div style="flex:1;min-width:0;">
          <div style="font-weight:600;font-size:0.94rem;">${escapeHtml(p.name)}</div>
          <div style="font-size:0.8rem;color:var(--ink-muted);">${escapeHtml(p.categoryLabel)}</div>
        </div>
        <strong class="price">${formatMoney(p.price)}</strong>
      </a>
    `
      )
      .join('');

    listEl.querySelectorAll('a[data-link]').forEach((a) =>
      a.addEventListener('click', closeSearchModal)
    );
  };

  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-head">
        <h2 style="font-size:1.05rem;font-weight:700;display:flex;align-items:center;gap:0.5rem;">
          ${icon('search')} ابحث في متجر مَدَار
        </h2>
        <button type="button" class="icon-btn" id="close-search-btn" aria-label="إغلاق">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <input id="live-search-input" class="input" type="search" placeholder="ابحث باسم المنتج أو الفئة (مثل: سماعة، مصباح، قهوة...)" autocomplete="off" />
        <div id="search-results-container" class="search-results-list"></div>
      </div>
    </div>
  `;

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');

  const input = modal.querySelector('#live-search-input');
  renderResults('');
  setTimeout(() => input?.focus(), 60);

  input?.addEventListener('input', (e) => renderResults(e.target.value));
  modal.querySelector('#close-search-btn')?.addEventListener('click', closeSearchModal);
}

export function closeSearchModal() {
  const modal = document.getElementById('search-modal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
}

export function renderOrderTimeline(status) {
  const steps = [
    { key: 'confirmed', label: 'تم تأكيد الطلب' },
    { key: 'processing', label: 'قيد التجهيز' },
    { key: 'shipped', label: 'تم الشحن' },
    { key: 'delivered', label: 'تم التوصيل' },
  ];
  const currentStep = ORDER_STATUS_META[status]?.step ?? 0;

  if (status === 'cancelled') {
    return `<div style="margin-top:1.25rem;"><span class="badge badge-danger">تم إلغاء هذا الطلب</span></div>`;
  }

  return `
    <div class="order-timeline">
      ${steps
        .map((st, idx) => {
          const stepNum = idx + 1;
          const isDone = currentStep >= stepNum;
          const isActive = currentStep === stepNum;
          return `
            <div class="timeline-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}">
              <div class="timeline-dot">${isDone ? icon('check', 'icon-sm') : stepNum}</div>
              <span>${st.label}</span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}
