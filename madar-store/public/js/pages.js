import { api } from './api.js';
import { icon } from './icons.js';
import {
  openCartDrawer,
  renderOrderTimeline,
  renderProductCard,
  renderStars,
} from './components.js';
import { launchPayPalCheckout } from './paypal.js';
import {
  addToCart,
  clearCart,
  escapeHtml,
  formatDate,
  formatMoney,
  getCartSubtotal,
  isWishlisted,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  removeFromCart,
  setPromoCode,
  setShippingMethod,
  showToast,
  state,
  toggleWishlist,
  updateCartQty,
} from './state.js';

function setMeta(title, description) {
  document.title = title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && description) meta.setAttribute('content', description);
}

/* ==========================================================================
   1. Home Page (/)
   ========================================================================== */
export function renderHomePage(container) {
  setMeta(
    'مَدَار — متجر المنتجات المادية العصرية',
    'تشكيلة منتقاة من الصوتيات، الإضاءة المكتبية، الحقائب اليومية، وأدوات القهوة المختصة بتصميم عصري وشحن سريع.'
  );

  const catImages = {
    audio: '/images/headphones.jpg',
    lighting: '/images/lamp.jpg',
    coffee: '/images/coffee-kit.jpg',
    carry: '/images/backpack.jpg',
  };

  let activeCat = 'all';

  const drawProducts = () => {
    const grid = container.querySelector('#home-products-grid');
    if (!grid) return;
    const list =
      activeCat === 'all'
        ? state.products
        : state.products.filter((p) => p.category === activeCat);
    grid.innerHTML = list.map((p) => renderProductCard(p)).join('');
  };

  container.innerHTML = `
    <!-- Hero Section -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-content">
          <span class="hero-kicker">مجموعة الشتاء الجديدة 2026</span>
          <h1 class="hero-title">قطع مدروسة تُرافق تفاصيل يومك بهدوء وأناقة</h1>
          <p class="hero-desc">
            في متجر <strong>مَدَار</strong> نختار منتجات مادية بخامات أصلية وتصميم عملي يدوم لسنوات — من السماعات العازلة للضوضاء وإضاءة المكتب الدافئة إلى أدوات القهوة وحقائب التنقل.
          </p>
          <div class="hero-ctas">
            <a href="/shop" data-link class="btn btn-primary btn-lg">
              تسوّق المجموعة الكاملة
              ${icon('arrowLeft', 'icon-sm')}
            </a>
            <a href="/product/signature-desk-collection" data-link class="btn btn-secondary btn-lg">
              اكتشف مجموعة المكتب
            </a>
          </div>
          <div class="hero-metrics">
            <div class="hero-metric">
              <strong class="num">+4,200</strong>
              <span>عميل سعيد</span>
            </div>
            <div class="hero-metric">
              <strong class="num">4.9 / 5</strong>
              <span>متوسط التقييمات</span>
            </div>
            <div class="hero-metric">
              <strong>سنتان</strong>
              <span>ضمان رسمي شامل</span>
            </div>
          </div>
        </div>
        <div class="hero-media">
          <img src="/images/hero-banner.jpg" alt="تشكيلة منتجات مَدَار المادية العصرية على حجر الترافرتين الدافئ" />
        </div>
      </div>
    </section>

    <!-- Trust Strip -->
    <section class="trust-strip" aria-label="مميزات التسوق">
      <div class="container trust-grid">
        <div class="trust-item">
          <div class="trust-icon">${icon('truck')}</div>
          <div>
            <h3>شحن سريع ومجاني</h3>
            <p>مجاني للطلبات فوق 100$ مع تتبع مباشر حتى باب المنزل.</p>
          </div>
        </div>
        <div class="trust-item">
          <div class="trust-icon">${icon('shield')}</div>
          <div>
            <h3>ضمان حقيقي سنتان</h3>
            <p>استبدال أو صيانة مضمونة لجميع المنتجات ضد عيوب التصنيع.</p>
          </div>
        </div>
        <div class="trust-item">
          <div class="trust-icon">${icon('lock')}</div>
          <div>
            <h3>دفع آمن ومرن</h3>
            <p>جاهزية كاملة لبوابة PayPal Checkout بالإضافة للدفع عند الاستلام.</p>
          </div>
        </div>
        <div class="trust-item">
          <div class="trust-icon">${icon('refresh')}</div>
          <div>
            <h3>استرجاع خلال 14 يومًا</h3>
            <p>سياسة استبدال واسترجاع سهلة وبدون تعقيد لراحة بالك.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">الأقسام</span>
            <h2 class="section-title">تسوّق حسب الفئة</h2>
          </div>
          <a href="/shop" data-link class="btn btn-ghost">
            عرض جميع المنتجات ${icon('arrowLeft', 'icon-sm')}
          </a>
        </div>

        <div class="categories-grid">
          ${state.categories
            .map(
              (cat) => `
            <a href="/shop?category=${encodeURIComponent(cat.id)}" data-link class="category-card">
              <div class="category-thumb">
                <img src="${catImages[cat.id] || '/images/bundle-desk.jpg'}" alt="${escapeHtml(cat.label)}" loading="eager" />
              </div>
              <div class="category-body">
                <div>
                  <h3>${escapeHtml(cat.label)}</h3>
                  <span>${cat.count} منتجات</span>
                </div>
                ${icon('arrowLeft', 'icon-sm')}
              </div>
            </a>
          `
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- Featured Products with Interactive Category Tabs -->
    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">الكتالوج</span>
            <h2 class="section-title">أبرز منتجاتنا المختارة</h2>
            <p class="section-subtitle">اختر فئة لتصفية المنتجات فورًا أو اضغط على أي منتج لاستعراض صفحته المستقلة.</p>
          </div>
          <div class="filter-chips" id="home-cat-chips">
            <button type="button" class="chip active" data-cat="all">الكل</button>
            ${state.categories
              .map(
                (cat) =>
                  `<button type="button" class="chip" data-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div id="home-products-grid" class="products-grid"></div>
      </div>
    </section>

    <!-- Editorial Split Showcase -->
    <section class="section">
      <div class="container">
        <div class="editorial-split">
          <div class="editorial-media">
            <img src="/images/bundle-desk.jpg" alt="مجموعة المكتب المتكاملة من مَدَار" loading="eager" />
          </div>
          <div class="editorial-content">
            <span class="section-eyebrow">إصدار متناغم</span>
            <h2 class="section-title">مجموعة المكتب المتكاملة — وفر 17%</h2>
            <p>
              اجمع بين التركيز والهدوء البصري في صندوق واحد: سماعة أورا اللاسلكية، مصباح سولا النحاسي، إبريق ألاباستر السيراميكي، ودفتر سييرا الجلدي.
            </p>
            <ul class="editorial-perks">
              <li>${icon('check', 'icon-sm')} توفير فوري بقيمة 67$ مقارنة بالشراء المنفصل</li>
              <li>${icon('check', 'icon-sm')} تغليف هدايا صلب مع بطاقة إهداء شخصية</li>
              <li>${icon('check', 'icon-sm')} شحن سريع مجاني وتتبع مباشر</li>
            </ul>
            <div style="margin-top:0.5rem;">
              <a href="/product/signature-desk-collection" data-link class="btn btn-clay btn-lg">
                استعرض المجموعة الآن — 329$
                ${icon('arrowLeft', 'icon-sm')}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Testimonials -->
    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">آراء العملاء</span>
            <h2 class="section-title">تجارب حقيقية مع منتجات مَدَار</h2>
          </div>
        </div>
        <div class="reviews-grid">
          <article class="review-card">
            ${renderStars(5)}
            <p class="review-text">«التغليف نفسه يعكس اهتمامًا غير عادي بالتفاصيل. سماعة أورا أصبحت جزءًا أساسيًا من يومي في المكتب والسفر، والعزل ممتاز فعلًا.»</p>
            <div class="review-author">
              <strong>طارق المنصور</strong>
              <span>القاهرة · طلب موثّق</span>
            </div>
          </article>
          <article class="review-card">
            ${renderStars(5)}
            <p class="review-text">«طقم ترشيح القهوة متوازن جدًا في اليد والسيراميك خامته فاخرة. التوصيل وصلني خلال يومين فقط بحالة مثالية.»</p>
            <div class="review-author">
              <strong>يوسف بدران</strong>
              <span>الرياض · طلب موثّق</span>
            </div>
          </article>
          <article class="review-card">
            ${renderStars(5)}
            <p class="review-text">«مصباح سولا غيّر شكل مكتبي بالكامل بالليل، إضاءته دافئة ومريحة للعين وتشغيله بدون أسلاك مريح جدًا.»</p>
            <div class="review-author">
              <strong>سارة خالد</strong>
              <span>دبي · طلب موثّق</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Newsletter -->
    <section class="section">
      <div class="container">
        <div class="newsletter-box">
          <div>
            <span class="section-eyebrow">النشرة البريدية</span>
            <h2 class="section-title">احصل على خصم 15% على أول طلب</h2>
            <p class="section-subtitle">اشترك لتصلك الإصدارات الجديدة والعروض الحصرية مباشرة إلى بريدك الإلكتروني.</p>
          </div>
          <form id="newsletter-form" class="newsletter-form">
            <input id="newsletter-email" type="email" class="input" dir="ltr" placeholder="name@example.com" required />
            <button type="submit" class="btn btn-primary">اشتراك</button>
          </form>
        </div>
      </div>
    </section>
  `;

  drawProducts();

  container.querySelectorAll('#home-cat-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCat = chip.dataset.cat;
      container.querySelectorAll('#home-cat-chips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      drawProducts();
    });
  });

  container.querySelector('#newsletter-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = container.querySelector('#newsletter-email');
    const btn = e.currentTarget.querySelector('button[type="submit"]');
    const email = input.value.trim();
    if (!email) return;
    btn.disabled = true;
    try {
      const res = await api.subscribeNewsletter(email);
      showToast(res.message, 'success');
      input.value = '';
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

/* ==========================================================================
   2. Shop / Catalog Page (/shop)
   ========================================================================== */
export async function renderShopPage(container, queryParams) {
  setMeta('المتجر الكامل — مَدَار', 'تصفّح جميع منتجات مَدَار مع خيارات البحث والتصفية والترتيب.');

  let filters = {
    category: queryParams.get('category') || 'all',
    search: queryParams.get('q') || '',
    sort: queryParams.get('sort') || 'featured',
    inStock: queryParams.get('inStock') === 'true',
  };

  container.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <a href="/" data-link>الرئيسية</a>
          <span>/</span>
          <span>المتجر</span>
        </nav>
        <h1>جميع المنتجات</h1>
        <p>اكتشف تشكيلتنا الكاملة من الصوتيات والإضاءة وأدوات القهوة وحقائب التنقل اليومية.</p>
      </div>
    </div>

    <section class="section-tight">
      <div class="container">
        <div class="shop-toolbar">
          <div class="filter-chips" id="shop-cat-chips">
            <button type="button" class="chip ${filters.category === 'all' ? 'active' : ''}" data-cat="all">الكل</button>
            ${state.categories
              .map(
                (c) =>
                  `<button type="button" class="chip ${filters.category === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
              )
              .join('')}
          </div>

          <div class="shop-controls">
            <input id="shop-search" class="input shop-search-input" type="search" placeholder="ابحث عن منتج..." value="${escapeHtml(filters.search)}" />
            <label class="toggle-label">
              <input id="shop-instock" type="checkbox" ${filters.inStock ? 'checked' : ''} />
              المتوفر فقط
            </label>
            <select id="shop-sort" class="select sort-select" aria-label="ترتيب المنتجات">
              <option value="featured" ${filters.sort === 'featured' ? 'selected' : ''}>الأبرز والأكثر مبيعًا</option>
              <option value="price_asc" ${filters.sort === 'price_asc' ? 'selected' : ''}>السعر: من الأقل للأعلى</option>
              <option value="price_desc" ${filters.sort === 'price_desc' ? 'selected' : ''}>السعر: من الأعلى للأقل</option>
              <option value="rating" ${filters.sort === 'rating' ? 'selected' : ''}>الأعلى تقييمًا</option>
            </select>
          </div>
        </div>

        <div id="shop-count" style="font-size:0.88rem;color:var(--ink-muted);margin-bottom:1.15rem;"></div>
        <div id="shop-grid" class="products-grid"><div class="spinner" style="grid-column:1/-1;"></div></div>
      </div>
    </section>
  `;

  const loadAndRender = async () => {
    const grid = container.querySelector('#shop-grid');
    const countEl = container.querySelector('#shop-count');
    if (!grid) return;

    try {
      const data = await api.getProducts({
        category: filters.category,
        search: filters.search,
        sort: filters.sort,
        inStock: filters.inStock ? 'true' : '',
      });
      countEl.textContent = `عرض ${data.total} منتج`;
      if (data.products.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <div class="empty-state-icon">${icon('search', 'icon-lg')}</div>
            <h3>لا توجد منتجات مطابقة</h3>
            <p>جرّب تعديل كلمات البحث أو إزالة الفلاتر الحالية.</p>
            <button type="button" class="btn btn-secondary" id="reset-filters-btn">إعادة ضبط الفلاتر</button>
          </div>
        `;
        grid.querySelector('#reset-filters-btn')?.addEventListener('click', () => {
          filters = { category: 'all', search: '', sort: 'featured', inStock: false };
          container.querySelector('#shop-search').value = '';
          container.querySelector('#shop-instock').checked = false;
          container.querySelector('#shop-sort').value = 'featured';
          container.querySelectorAll('#shop-cat-chips .chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.cat === 'all');
          });
          loadAndRender();
        });
      } else {
        grid.innerHTML = data.products.map((p) => renderProductCard(p)).join('');
      }
    } catch (err) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>${escapeHtml(err.message)}</p></div>`;
    }
  };

  container.querySelectorAll('#shop-cat-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      filters.category = chip.dataset.cat;
      container.querySelectorAll('#shop-cat-chips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      loadAndRender();
    });
  });

  let searchTimer;
  container.querySelector('#shop-search')?.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      filters.search = e.target.value;
      loadAndRender();
    }, 180);
  });

  container.querySelector('#shop-instock')?.addEventListener('change', (e) => {
    filters.inStock = e.target.checked;
    loadAndRender();
  });

  container.querySelector('#shop-sort')?.addEventListener('change', (e) => {
    filters.sort = e.target.value;
    loadAndRender();
  });

  await loadAndRender();
}

/* ==========================================================================
   3. Dedicated Product Detail Page (/product/:slug)
   ========================================================================== */
export async function renderProductPage(container, slug, navigate) {
  container.innerHTML = `<div class="container section-tight"><div class="spinner"></div></div>`;

  let product;
  let related = [];
  try {
    const data = await api.getProduct(slug);
    product = data.product;
    related = data.related || [];
  } catch {
    setMeta('المنتج غير موجود — مَدَار');
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          <div class="empty-state-icon">${icon('package', 'icon-lg')}</div>
          <h3>عذرًا، لم نعثر على هذا المنتج</h3>
          <p>ربما تم نقله أو نفذت كميته مؤقتًا.</p>
          <a href="/shop" data-link class="btn btn-primary">العودة إلى المتجر</a>
        </div>
      </div>
    `;
    return;
  }

  setMeta(`${product.name} — مَدَار`, product.shortDescription);

  let selectedVariant = (product.variants || [])[0] || { id: 'default', label: 'قياسي', priceDelta: 0 };
  let quantity = 1;
  let activeImage = product.images[0];

  const getCurrentPrice = () => Number(product.price) + (Number(selectedVariant.priceDelta) || 0);
  const savings = product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const renderPage = () => {
    const wishlisted = isWishlisted(product.id);
    const price = getCurrentPrice();

    container.innerHTML = `
      <section class="section-tight">
        <div class="container">
          <nav class="breadcrumbs" aria-label="مسار التنقل">
            <a href="/" data-link>الرئيسية</a>
            <span>/</span>
            <a href="/shop" data-link>المتجر</a>
            <span>/</span>
            <a href="/shop?category=${encodeURIComponent(product.category)}" data-link>${escapeHtml(product.categoryLabel)}</a>
            <span>/</span>
            <span>${escapeHtml(product.shortName || product.name)}</span>
          </nav>

          <div class="product-detail-layout">
            <!-- Gallery -->
            <div>
              <div class="gallery-main">
                ${product.badge ? `<span class="badge badge-accent product-badge-pos">${escapeHtml(product.badge)}</span>` : ''}
                <img id="pdp-main-img" src="${escapeHtml(activeImage)}" alt="${escapeHtml(product.name)}" />
              </div>
              ${
                product.images.length > 1
                  ? `
                <div class="gallery-thumbs">
                  ${product.images
                    .map(
                      (img) => `
                    <button type="button" class="gallery-thumb ${img === activeImage ? 'active' : ''}" data-thumb="${escapeHtml(img)}">
                      <img src="${escapeHtml(img)}" alt="${escapeHtml(product.name)}" />
                    </button>
                  `
                    )
                    .join('')}
                </div>
              `
                  : ''
              }
            </div>

            <!-- Details Panel -->
            <div class="pdp-panel">
              <div>
                <span class="section-eyebrow" style="margin-bottom:0.2rem;">${escapeHtml(product.categoryLabel)}</span>
                <h1 class="pdp-title">${escapeHtml(product.name)}</h1>
              </div>

              <div class="pdp-meta-row">
                <span style="display:inline-flex;align-items:center;gap:0.4rem;">
                  ${renderStars(product.rating)}
                  <strong class="num">${product.rating}</strong>
                  <span>(<span class="num">${product.reviewCount}</span> تقييم)</span>
                </span>
                <span>رمز المنتج: <span class="num" style="font-weight:600;">${escapeHtml(product.sku)}</span></span>
                ${
                  product.stock > 5
                    ? `<span class="badge badge-success">متوفر (${product.stock} قطعة)</span>`
                    : product.stock > 0
                      ? `<span class="badge badge-warning">كمية محدودة (${product.stock} متبقي)</span>`
                      : `<span class="badge badge-danger">نفد المخزون</span>`
                }
              </div>

              <div class="pdp-price-box">
                <span id="pdp-price" class="price pdp-price">${formatMoney(price)}</span>
                ${product.compareAtPrice ? `<span class="price pdp-compare">${formatMoney(product.compareAtPrice)}</span>` : ''}
                ${savings > 0 ? `<span class="badge badge-clay">وفر ${savings}%</span>` : ''}
              </div>

              <p style="color:var(--ink-secondary);line-height:1.8;">${escapeHtml(product.description)}</p>

              ${
                product.variants && product.variants.length > 0
                  ? `
                <div class="variant-section">
                  <label>الخيار المختار: <span id="pdp-variant-label" style="color:var(--accent);">${escapeHtml(selectedVariant.label)}</span></label>
                  <div class="variant-list">
                    ${product.variants
                      .map(
                        (v) => `
                      <button type="button" class="variant-btn ${v.id === selectedVariant.id ? 'active' : ''}" data-variant-id="${escapeHtml(v.id)}">
                        <span class="variant-swatch" style="background:${escapeHtml(v.hex)};"></span>
                        <span>${escapeHtml(v.label)}</span>
                        ${v.priceDelta ? `<span class="price" style="font-size:0.78rem;opacity:0.8;">+${formatMoney(v.priceDelta)}</span>` : ''}
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                  : ''
              }

              <div class="pdp-buy-row">
                <div class="qty-stepper" aria-label="الكمية">
                  <button type="button" id="pdp-qty-dec" aria-label="إنقاص الكمية">${icon('minus', 'icon-sm')}</button>
                  <span id="pdp-qty-val" class="num">${quantity}</span>
                  <button type="button" id="pdp-qty-inc" aria-label="زيادة الكمية">${icon('plus', 'icon-sm')}</button>
                </div>

                <button type="button" class="btn btn-primary btn-lg" id="pdp-add-btn" style="flex:1;min-width:170px;" ${product.stock < 1 ? 'disabled' : ''}>
                  ${icon('bag', 'icon-sm')}
                  ${product.stock < 1 ? 'غير متوفر حاليًا' : 'أضف إلى السلة'}
                </button>

                <button type="button" class="btn btn-secondary btn-lg" id="pdp-buy-now-btn" ${product.stock < 1 ? 'disabled' : ''}>
                  اشترِ الآن
                </button>

                <button
                  type="button"
                  class="btn btn-secondary btn-lg"
                  id="pdp-wishlist-btn"
                  aria-label="المفضلة"
                  style="padding-inline:0.95rem;color:${wishlisted ? 'var(--clay)' : 'var(--ink-secondary)'};"
                >
                  ${icon(wishlisted ? 'heartFilled' : 'heart')}
                </button>
              </div>

              <ul class="pdp-highlights">
                ${(product.highlights || [])
                  .map((h) => `<li>${icon('check', 'icon-sm')} <span>${escapeHtml(h)}</span></li>`)
                  .join('')}
              </ul>

              <div class="accordion-group">
                <div class="accordion-item open">
                  <button type="button" class="accordion-trigger">
                    المواصفات التقنية
                    ${icon('chevronDown', 'icon-sm')}
                  </button>
                  <div class="accordion-panel">
                    <table class="specs-table">
                      ${Object.entries(product.specs || {})
                        .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
                        .join('')}
                    </table>
                  </div>
                </div>
                <div class="accordion-item">
                  <button type="button" class="accordion-trigger">
                    الشحن والتوصيل والإرجاع
                    ${icon('chevronDown', 'icon-sm')}
                  </button>
                  <div class="accordion-panel">
                    <p>شحن قياسي مجاني للطلبات فوق 100$ (يصل خلال 3–5 أيام عمل)، أو شحن سريع خلال 24–48 ساعة مقابل 20$. نوفر إرجاعًا واستبدالًا مجانيًا خلال 14 يومًا من استلام الطلب بشرط الحفاظ على التغليف الأصلي.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Reviews Section -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="section-eyebrow">التقييمات</span>
              <h2 class="section-title">آراء العملاء عن هذا المنتج</h2>
            </div>
          </div>

          <div class="pdp-reviews-layout">
            <div style="display:grid;gap:1rem;" id="pdp-reviews-list">
              ${
                (product.reviews || []).length === 0
                  ? `<div class="surface-card"><p style="color:var(--ink-muted);">كن أول من يقيّم هذا المنتج!</p></div>`
                  : product.reviews
                      .map(
                        (r) => `
                  <article class="review-card">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;">
                      ${renderStars(r.rating)}
                      <span style="font-size:0.8rem;color:var(--ink-muted);">${escapeHtml(r.date)}</span>
                    </div>
                    <p class="review-text">${escapeHtml(r.comment)}</p>
                    <div class="review-author">
                      <strong>${escapeHtml(r.author)}</strong>
                      <span>تقييم محفوظ</span>
                    </div>
                  </article>
                `
                      )
                      .join('')
              }
            </div>

            <form id="pdp-review-form" class="surface-card" style="display:grid;gap:1rem;">
              <h3 style="font-size:1.1rem;font-weight:700;">أضف تقييمك</h3>
              <div class="field">
                <label for="rev-author">الاسم</label>
                <input id="rev-author" class="input" type="text" placeholder="مثال: خالد أحمد" required />
              </div>
              <div class="field">
                <label for="rev-rating">التقييم</label>
                <select id="rev-rating" class="select">
                  <option value="5">5 نجوم — ممتاز جدًا</option>
                  <option value="4">4 نجوم — جيد جدًا</option>
                  <option value="3">3 نجوم — جيد</option>
                  <option value="2">نجمتان — مقبول</option>
                  <option value="1">نجمة واحدة</option>
                </select>
              </div>
              <div class="field">
                <label for="rev-comment">تعليقك</label>
                <textarea id="rev-comment" class="textarea" placeholder="شاركنا تجربتك مع المنتج..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">إرسال التقييم</button>
            </form>
          </div>
        </div>
      </section>

      <!-- Related Products -->
      ${
        related.length > 0
          ? `
        <section class="section">
          <div class="container">
            <div class="section-head">
              <div>
                <span class="section-eyebrow">قد يعجبك أيضًا</span>
                <h2 class="section-title">منتجات متناسقة</h2>
              </div>
            </div>
            <div class="products-grid" style="grid-template-columns:repeat(auto-fill, minmax(250px, 1fr));">
              ${related.map((p) => renderProductCard(p)).join('')}
            </div>
          </div>
        </section>
      `
          : ''
      }
    `;

    // Bind events
    container.querySelectorAll('[data-thumb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeImage = btn.dataset.thumb;
        const mainImg = container.querySelector('#pdp-main-img');
        if (mainImg) mainImg.src = activeImage;
        container.querySelectorAll('[data-thumb]').forEach((b) =>
          b.classList.toggle('active', b.dataset.thumb === activeImage)
        );
      });
    });

    container.querySelectorAll('[data-variant-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedVariant = product.variants.find((v) => v.id === btn.dataset.variantId) || selectedVariant;
        container.querySelector('#pdp-variant-label').textContent = selectedVariant.label;
        container.querySelector('#pdp-price').textContent = formatMoney(getCurrentPrice());
        container.querySelectorAll('[data-variant-id]').forEach((b) =>
          b.classList.toggle('active', b.dataset.variantId === selectedVariant.id)
        );
      });
    });

    container.querySelector('#pdp-qty-dec')?.addEventListener('click', () => {
      quantity = Math.max(1, quantity - 1);
      container.querySelector('#pdp-qty-val').textContent = String(quantity);
    });

    container.querySelector('#pdp-qty-inc')?.addEventListener('click', () => {
      quantity = Math.min(product.stock || 99, quantity + 1);
      container.querySelector('#pdp-qty-val').textContent = String(quantity);
    });

    container.querySelector('#pdp-add-btn')?.addEventListener('click', () => {
      if (addToCart(product, selectedVariant, quantity)) {
        openCartDrawer();
      }
    });

    container.querySelector('#pdp-buy-now-btn')?.addEventListener('click', () => {
      if (addToCart(product, selectedVariant, quantity)) {
        navigate('/checkout');
      }
    });

    container.querySelector('#pdp-wishlist-btn')?.addEventListener('click', () => {
      toggleWishlist(product.id, product.shortName || product.name);
      renderPage();
    });

    container.querySelectorAll('.accordion-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        trigger.closest('.accordion-item')?.classList.toggle('open');
      });
    });

    container.querySelector('#pdp-review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.currentTarget.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const res = await api.addReview(product.slug, {
          author: container.querySelector('#rev-author').value.trim(),
          rating: Number(container.querySelector('#rev-rating').value),
          comment: container.querySelector('#rev-comment').value.trim(),
        });
        product = res.product;
        showToast('شكرًا لك! تم حفظ تقييمك بنجاح.', 'success');
        renderPage();
      } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
      }
    });
  };

  renderPage();
}

/* ==========================================================================
   4. Full Cart Page (/cart)
   ========================================================================== */
export async function renderCartPage(container) {
  setMeta('سلة المشتريات — مَدَار');

  const draw = async () => {
    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="page-banner"><div class="container"><h1>سلة المشتريات</h1></div></div>
        <section class="section">
          <div class="container">
            <div class="empty-state">
              <div class="empty-state-icon">${icon('bag', 'icon-lg')}</div>
              <h3>سلة المشتريات فارغة حاليًا</h3>
              <p>أضف منتجاتك المفضلة لتبدأ رحلة الطلب.</p>
              <a href="/shop" data-link class="btn btn-primary btn-lg">تصفح المتجر</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    let quote = null;
    try {
      quote = await api.quoteCart({
        items: state.cart.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        shippingMethod: state.shippingMethod,
        promoCode: state.promoCode || null,
      });
    } catch {
      quote = null;
    }

    const subtotal = quote ? quote.pricing.subtotal : getCartSubtotal();
    const discount = quote ? quote.pricing.discount : 0;
    const shippingFee = quote ? quote.pricing.shippingFee : 0;
    const total = quote ? quote.pricing.total : subtotal;

    container.innerHTML = `
      <div class="page-banner">
        <div class="container">
          <nav class="breadcrumbs"><a href="/" data-link>الرئيسية</a><span>/</span><span>سلة المشتريات</span></nav>
          <h1>سلة المشتريات</h1>
        </div>
      </div>

      <section class="section-tight">
        <div class="container two-col-layout">
          <div class="surface-card" style="display:grid;gap:1rem;">
            ${state.cart
              .map(
                (item) => `
              <div class="cart-line" style="grid-template-columns:96px minmax(0,1fr);align-items:center;">
                <a href="/product/${escapeHtml(item.slug)}" data-link class="cart-line-img" style="width:96px;height:96px;">
                  <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
                </a>
                <div style="display:grid;gap:0.35rem;">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;">
                    <div>
                      <a href="/product/${escapeHtml(item.slug)}" data-link style="font-weight:600;font-size:1rem;">${escapeHtml(item.name)}</a>
                      <div style="font-size:0.84rem;color:var(--ink-muted);">${escapeHtml(item.variantLabel)}</div>
                    </div>
                    <strong class="price" style="font-size:1.08rem;">${formatMoney(item.unitPrice * item.quantity)}</strong>
                  </div>
                  <div class="cart-line-actions">
                    <div class="qty-mini" style="height:34px;">
                      <button type="button" data-page-dec="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}">${icon('minus', 'icon-sm')}</button>
                      <span class="num">${item.quantity}</span>
                      <button type="button" data-page-inc="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}">${icon('plus', 'icon-sm')}</button>
                    </div>
                    <button type="button" class="remove-btn" data-page-remove="${escapeHtml(item.productId)}" data-variant="${escapeHtml(item.variantId)}">
                      ${icon('trash', 'icon-sm')} حذف
                    </button>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <aside class="surface-card sticky-summary" style="display:grid;gap:1rem;">
            <h2 style="font-size:1.15rem;font-weight:700;">ملخص الطلب</h2>

            <form id="cart-promo-form" class="promo-row">
              <input id="cart-promo-input" class="input" type="text" dir="ltr" placeholder="كود الخصم (MADAR10)" value="${escapeHtml(state.promoCode)}" />
              <button type="submit" class="btn btn-secondary btn-sm">تطبيق</button>
            </form>
            ${quote?.promoError ? `<div class="field-error">${escapeHtml(quote.promoError)}</div>` : ''}
            ${quote?.promoCode ? `<div style="font-size:0.82rem;color:var(--success);display:flex;align-items:center;justify-content:space-between;"><span>تم تطبيق ${escapeHtml(quote.promoCode)}: ${escapeHtml(quote.promoDescription)}</span><button type="button" id="clear-promo-btn" style="color:var(--danger);font-weight:600;">إزالة</button></div>` : ''}

            <div style="display:grid;gap:0.55rem;padding-top:0.5rem;border-top:1px solid var(--border-light);">
              <div class="summary-row"><span>المجموع الفرعي</span><span class="price">${formatMoney(subtotal)}</span></div>
              ${discount > 0 ? `<div class="summary-row discount"><span>الخصم</span><span class="price">-${formatMoney(discount)}</span></div>` : ''}
              <div class="summary-row">
                <span>الشحن القياسي</span>
                <span>${shippingFee === 0 ? '<strong style="color:var(--success);">مجاني</strong>' : formatMoney(shippingFee)}</span>
              </div>
              <div class="summary-row total"><span>الإجمالي</span><span class="price">${formatMoney(total)}</span></div>
            </div>

            <a href="/checkout" data-link class="btn btn-primary btn-lg btn-block">
              المتابعة لإتمام الطلب
              ${icon('arrowLeft', 'icon-sm')}
            </a>
            <a href="/shop" data-link class="btn btn-ghost btn-block">مواصلة التسوق</a>
          </aside>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-page-inc]').forEach((b) =>
      b.addEventListener('click', () => { updateCartQty(b.dataset.pageInc, b.dataset.variant, 1); draw(); })
    );
    container.querySelectorAll('[data-page-dec]').forEach((b) =>
      b.addEventListener('click', () => { updateCartQty(b.dataset.pageDec, b.dataset.variant, -1); draw(); })
    );
    container.querySelectorAll('[data-page-remove]').forEach((b) =>
      b.addEventListener('click', () => { removeFromCart(b.dataset.pageRemove, b.dataset.variant); draw(); })
    );
    container.querySelector('#cart-promo-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      setPromoCode(container.querySelector('#cart-promo-input').value);
      draw();
    });
    container.querySelector('#clear-promo-btn')?.addEventListener('click', () => {
      setPromoCode('');
      draw();
    });
  };

  await draw();
}

/* ==========================================================================
   5. Checkout Page (/checkout)
   ========================================================================== */
export async function renderCheckoutPage(container, navigate) {
  setMeta('إتمام الطلب — مَدَار');

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="page-banner"><div class="container"><h1>إتمام الطلب</h1></div></div>
      <section class="section">
        <div class="container">
          <div class="empty-state">
            <div class="empty-state-icon">${icon('bag', 'icon-lg')}</div>
            <h3>لا توجد منتجات لإتمام طلبها</h3>
            <p>أضف منتجًا واحدًا على الأقل إلى سلتك للمتابعة إلى الدفع.</p>
            <a href="/shop" data-link class="btn btn-primary">تسوّق الآن</a>
          </div>
        </div>
      </section>
    `;
    return;
  }

  let paymentMethod = 'paypal';
  let quote = null;

  const buildLocalFallbackQuote = () => {
    const subtotal = getCartSubtotal();
    const method = state.shippingMethod === 'express' ? 'express' : 'standard';
    const shippingFee =
      method === 'express'
        ? state.config.shipping.expressFee
        : subtotal >= state.config.shipping.freeThreshold
          ? 0
          : state.config.shipping.standardFee;
    return {
      shippingMethod: method,
      shippingMethodLabel: method === 'express' ? 'شحن سريع (24–48 ساعة)' : 'شحن قياسي (3–5 أيام عمل)',
      promoCode: null,
      promoError: null,
      pricing: {
        currency: state.config.currency,
        subtotal,
        discount: 0,
        shippingFee,
        total: Math.round((subtotal + shippingFee) * 100) / 100,
      },
    };
  };

  const fetchQuote = async () => {
    try {
      quote = await api.quoteCart({
        items: state.cart.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        shippingMethod: state.shippingMethod,
        promoCode: state.promoCode || null,
      });
    } catch {
      quote = buildLocalFallbackQuote();
    }
  };

  await fetchQuote();

  const updateSummaryUI = () => {
    const box = container.querySelector('#checkout-summary-totals');
    if (!box || !quote) return;
    box.innerHTML = `
      <div class="summary-row"><span>المجموع الفرعي</span><span class="price">${formatMoney(quote.pricing.subtotal)}</span></div>
      ${quote.pricing.discount > 0 ? `<div class="summary-row discount"><span>الخصم (${escapeHtml(quote.promoCode)})</span><span class="price">-${formatMoney(quote.pricing.discount)}</span></div>` : ''}
      <div class="summary-row">
        <span>الشحن (${escapeHtml(quote.shippingMethodLabel)})</span>
        <span>${quote.pricing.shippingFee === 0 ? '<strong style="color:var(--success);">مجاني</strong>' : formatMoney(quote.pricing.shippingFee)}</span>
      </div>
      <div class="summary-row total"><span>الإجمالي المستحق</span><span class="price">${formatMoney(quote.pricing.total)}</span></div>
    `;
    const promoMsg = container.querySelector('#checkout-promo-msg');
    if (promoMsg) {
      if (quote.promoError) {
        promoMsg.innerHTML = `<span class="field-error">${escapeHtml(quote.promoError)}</span>`;
      } else if (quote.promoCode) {
        promoMsg.innerHTML = `<span style="font-size:0.82rem;color:var(--success);">تم تطبيق كود ${escapeHtml(quote.promoCode)} بنجاح.</span>`;
      } else {
        promoMsg.innerHTML = '';
      }
    }
    const submitBtn = container.querySelector('#checkout-submit-btn');
    if (submitBtn && !submitBtn.disabled) {
      submitBtn.innerHTML =
        paymentMethod === 'cod'
          ? `${icon('checkCircle', 'icon-sm')} تأكيد الطلب — ${formatMoney(quote.pricing.total)}`
          : `${icon('lock', 'icon-sm')} المتابعة للدفع عبر PayPal — ${formatMoney(quote.pricing.total)}`;
      submitBtn.className = paymentMethod === 'cod' ? 'btn btn-primary btn-lg btn-block' : 'btn btn-paypal btn-lg btn-block';
    }
  };

  const paypalModeLabel = state.config.paypal?.readyForLiveApi
    ? `مربوط ببوابة PayPal (${state.config.paypal.mode})`
    : 'وضع المحاكاة التفاعلي (جاهز للربط الفوري)';

  container.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <nav class="breadcrumbs">
          <a href="/" data-link>الرئيسية</a><span>/</span>
          <a href="/cart" data-link>السلة</a><span>/</span>
          <span>إتمام الطلب</span>
        </nav>
        <h1>إتمام الطلب</h1>
        <p>أدخل بيانات التوصيل واختر وسيلة الدفع المناسبة لك — تُحسب الأسعار وتُحفظ الطلبات مباشرة على الخادم.</p>
      </div>
    </div>

    <section class="section-tight">
      <div class="container two-col-layout">
        <form id="checkout-form" style="display:grid;gap:1.5rem;" novalidate>
          <!-- Shipping Details -->
          <div class="surface-card" style="display:grid;gap:1.1rem;">
            <h2 style="font-size:1.15rem;font-weight:700;display:flex;align-items:center;gap:0.5rem;">
              ${icon('mapPin')} 1. بيانات العميل وعنوان التوصيل
            </h2>
            <div class="form-grid-2">
              <div class="field">
                <label for="co-name">الاسم الكامل *</label>
                <input id="co-name" name="fullName" class="input" type="text" placeholder="مثال: أحمد محمد علي" required />
                <span class="field-error" data-err="fullName"></span>
              </div>
              <div class="field">
                <label for="co-email">البريد الإلكتروني *</label>
                <input id="co-email" name="email" class="input" type="email" dir="ltr" placeholder="name@example.com" required />
                <span class="field-error" data-err="email"></span>
              </div>
              <div class="field">
                <label for="co-phone">رقم الهاتف *</label>
                <input id="co-phone" name="phone" class="input" type="tel" dir="ltr" placeholder="+20 100 555 1234" required />
                <span class="field-error" data-err="phone"></span>
              </div>
              <div class="field">
                <label for="co-country">الدولة *</label>
                <select id="co-country" name="country" class="select" required>
                  <option value="مصر">مصر</option>
                  <option value="السعودية">المملكة العربية السعودية</option>
                  <option value="الإمارات">الإمارات العربية المتحدة</option>
                  <option value="الكويت">الكويت</option>
                  <option value="الأردن">الأردن</option>
                  <option value="المغرب">المغرب</option>
                  <option value="أخرى">دولة أخرى</option>
                </select>
                <span class="field-error" data-err="country"></span>
              </div>
              <div class="field">
                <label for="co-city">المدينة / المحافظة *</label>
                <input id="co-city" name="city" class="input" type="text" placeholder="القاهرة" required />
                <span class="field-error" data-err="city"></span>
              </div>
              <div class="field">
                <label for="co-postal">الرمز البريدي (اختياري)</label>
                <input id="co-postal" name="postalCode" class="input" type="text" dir="ltr" placeholder="11728" />
              </div>
            </div>
            <div class="field">
              <label for="co-address">العنوان التفصيلي *</label>
              <input id="co-address" name="address" class="input" type="text" placeholder="اسم الشارع، رقم المبنى، الدور / الشقة" required />
              <span class="field-error" data-err="address"></span>
            </div>
            <div class="field">
              <label for="co-notes">ملاحظات للمندوب (اختياري)</label>
              <textarea id="co-notes" name="notes" class="textarea" style="min-height:74px;" placeholder="مواعيد التوصيل المفضلة أو تعليمات الوصول..."></textarea>
            </div>
          </div>

          <!-- Shipping Method -->
          <div class="surface-card" style="display:grid;gap:1rem;">
            <h2 style="font-size:1.15rem;font-weight:700;display:flex;align-items:center;gap:0.5rem;">
              ${icon('truck')} 2. طريقة الشحن
            </h2>
            <div class="option-list">
              <label class="option-card ${state.shippingMethod === 'standard' ? 'selected' : ''}" data-ship-card="standard">
                <div class="option-card-main">
                  <input type="radio" name="shippingMethod" value="standard" ${state.shippingMethod === 'standard' ? 'checked' : ''} />
                  <div>
                    <div class="option-card-title">شحن قياسي (3–5 أيام عمل)</div>
                    <div class="option-card-desc">مجاني للطلبات بقيمة 100$ أو أكثر، مع رقم تتبع.</div>
                  </div>
                </div>
                <strong class="price">${quote && quote.pricing.subtotal - quote.pricing.discount >= state.config.shipping.freeThreshold ? 'مجاني' : formatMoney(state.config.shipping.standardFee)}</strong>
              </label>
              <label class="option-card ${state.shippingMethod === 'express' ? 'selected' : ''}" data-ship-card="express">
                <div class="option-card-main">
                  <input type="radio" name="shippingMethod" value="express" ${state.shippingMethod === 'express' ? 'checked' : ''} />
                  <div>
                    <div class="option-card-title">شحن سريع (24–48 ساعة)</div>
                    <div class="option-card-desc">أولوية التجهيز والتسليم السريع حتى باب المنزل.</div>
                  </div>
                </div>
                <strong class="price">${formatMoney(state.config.shipping.expressFee)}</strong>
              </label>
            </div>
          </div>

          <!-- Payment Method -->
          <div class="surface-card" style="display:grid;gap:1rem;">
            <h2 style="font-size:1.15rem;font-weight:700;display:flex;align-items:center;gap:0.5rem;">
              ${icon('lock')} 3. وسيلة الدفع
            </h2>
            <div class="option-list">
              <label class="option-card selected" data-pay-card="paypal">
                <div class="option-card-main">
                  <input type="radio" name="paymentMethod" value="paypal" checked />
                  <div>
                    <div class="option-card-title">
                      الدفع عبر PayPal
                      <span class="badge badge-paypal">${escapeHtml(paypalModeLabel)}</span>
                    </div>
                    <div class="option-card-desc">بنية متكاملة مع PayPal Checkout API v2 لإنشاء وتأكيد الدفعات بأمان.</div>
                  </div>
                </div>
                ${icon('creditCard')}
              </label>

              <label class="option-card" data-pay-card="paypal_card">
                <div class="option-card-main">
                  <input type="radio" name="paymentMethod" value="paypal_card" />
                  <div>
                    <div class="option-card-title">بطاقة بنكية (Visa / Mastercard عبر PayPal)</div>
                    <div class="option-card-desc">مدعوم تلقائيًا عبر بوابة PayPal دون الحاجة لحساب PayPal مسبق.</div>
                  </div>
                </div>
                ${icon('shield')}
              </label>

              <label class="option-card" data-pay-card="cod">
                <div class="option-card-main">
                  <input type="radio" name="paymentMethod" value="cod" />
                  <div>
                    <div class="option-card-title">الدفع عند الاستلام</div>
                    <div class="option-card-desc">ادفع نقدًا أو عبر جهاز الدفع عند استلام طلبك.</div>
                  </div>
                </div>
                ${icon('cash')}
              </label>
            </div>
            <div class="paypal-integration-note">
              <strong>ملاحظة للمطور:</strong> يعمل PayPal الآن في وضع <code>sandbox_mock</code> لتجربة دورة الطلب الكاملة فورًا. لتفعيل الربط الحقيقي، أضف <code>PAYPAL_CLIENT_ID</code> و <code>PAYPAL_CLIENT_SECRET</code> داخل ملف <code>.env</code> فقط.
            </div>
          </div>

          <div id="checkout-global-error" class="field-error" style="display:none;font-size:0.9rem;background:var(--danger-bg);padding:0.85rem 1rem;border-radius:var(--radius-sm);"></div>

          <button type="submit" id="checkout-submit-btn" class="btn btn-paypal btn-lg btn-block"></button>
        </form>

        <!-- Order Summary Sidebar -->
        <aside class="surface-card sticky-summary" style="display:grid;gap:1.1rem;">
          <h2 style="font-size:1.15rem;font-weight:700;">ملخص طلبك</h2>
          <div style="display:grid;gap:0.85rem;max-height:320px;overflow-y:auto;">
            ${state.cart
              .map(
                (item) => `
              <div style="display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:0.75rem;align-items:center;">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" style="width:56px;height:56px;border-radius:8px;object-fit:cover;background:var(--bg-product);" />
                <div style="min-width:0;">
                  <div style="font-size:0.88rem;font-weight:600;line-height:1.3;">${escapeHtml(item.name)}</div>
                  <div style="font-size:0.76rem;color:var(--ink-muted);">${escapeHtml(item.variantLabel)} × <span class="num">${item.quantity}</span></div>
                </div>
                <strong class="price" style="font-size:0.92rem;">${formatMoney(item.unitPrice * item.quantity)}</strong>
              </div>
            `
              )
              .join('')}
          </div>

          <div style="display:grid;gap:0.45rem;padding-top:0.85rem;border-top:1px solid var(--border-light);">
            <div class="promo-row">
              <input id="checkout-promo-input" class="input" type="text" dir="ltr" placeholder="كود الخصم (WELCOME15)" value="${escapeHtml(state.promoCode)}" />
              <button type="button" id="checkout-promo-btn" class="btn btn-secondary btn-sm">تطبيق</button>
            </div>
            <div id="checkout-promo-msg"></div>
          </div>

          <div id="checkout-summary-totals" style="display:grid;gap:0.55rem;padding-top:0.75rem;border-top:1px solid var(--border-light);"></div>
        </aside>
      </div>
    </section>
  `;

  updateSummaryUI();

  container.querySelectorAll('input[name="shippingMethod"]').forEach((radio) => {
    radio.addEventListener('change', async (e) => {
      setShippingMethod(e.target.value);
      container.querySelectorAll('[data-ship-card]').forEach((el) =>
        el.classList.toggle('selected', el.dataset.shipCard === e.target.value)
      );
      await fetchQuote();
      updateSummaryUI();
    });
  });

  container.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      paymentMethod = e.target.value;
      container.querySelectorAll('[data-pay-card]').forEach((el) =>
        el.classList.toggle('selected', el.dataset.payCard === paymentMethod)
      );
      updateSummaryUI();
    });
  });

  container.querySelector('#checkout-promo-btn')?.addEventListener('click', async () => {
    const val = container.querySelector('#checkout-promo-input').value;
    setPromoCode(val);
    await fetchQuote();
    updateSummaryUI();
  });

  container.querySelector('#checkout-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const submitBtn = container.querySelector('#checkout-submit-btn');
    const globalErr = container.querySelector('#checkout-global-error');

    globalErr.style.display = 'none';
    form.querySelectorAll('[data-err]').forEach((el) => (el.textContent = ''));
    form.querySelectorAll('.error').forEach((el) => el.classList.remove('error'));

    const customer = {
      fullName: form.fullName.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      country: form.country.value,
      city: form.city.value.trim(),
      address: form.address.value.trim(),
      postalCode: form.postalCode.value.trim(),
      notes: form.notes.value.trim(),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'جارٍ تسجيل الطلب...';

    try {
      const created = await api.createOrder({
        customer,
        items: state.cart.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingMethod: state.shippingMethod,
        promoCode: state.promoCode || null,
        paymentMethod,
      });

      const order = created.order;

      if (created.requiresOnlinePayment) {
        submitBtn.textContent = 'جارٍ فتح بوابة PayPal...';
        const captured = await launchPayPalCheckout(order);
        if (!captured) {
          showToast('تم حفظ طلبك بانتظار الدفع — يمكنك إتمامه أو تتبعه من صفحة الطلبات.', 'default');
          clearCart();
          navigate(`/orders/${order.orderNumber}`);
          return;
        }
        clearCart();
        showToast(`تم الدفع وتأكيد طلبك رقم ${order.orderNumber}!`, 'success');
        navigate(`/orders/${captured.order.orderNumber}`);
      } else {
        clearCart();
        showToast(`تم تأكيد طلبك رقم ${order.orderNumber} بنجاح!`, 'success');
        navigate(`/orders/${order.orderNumber}`);
      }
    } catch (err) {
      if (err.fieldErrors) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
          const errEl = form.querySelector(`[data-err="${field}"]`);
          const inputEl = form.querySelector(`[name="${field}"]`);
          if (errEl) errEl.textContent = msg;
          if (inputEl) inputEl.classList.add('error');
        });
      }
      globalErr.textContent = err.message;
      globalErr.style.display = 'block';
      submitBtn.disabled = false;
      updateSummaryUI();
    }
  });
}

/* ==========================================================================
   6. Orders Tracking & Saved Ledger (/orders)
   ========================================================================== */
export async function renderOrdersPage(container) {
  setMeta('الطلبات وتتبع الشحن — مَدَار');

  let searchQuery = '';
  let statusFilter = 'all';

  container.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <nav class="breadcrumbs"><a href="/" data-link>الرئيسية</a><span>/</span><span>الطلبات</span></nav>
        <h1>الطلبات المسجّلة وتتبّع الشحن</h1>
        <p>جميع الطلبات محفوظة بشكل دائم في قاعدة بيانات المتجر. ابحث برقم الطلب أو البريد الإلكتروني، أو حدّث حالة الطلب لتجربة دورة العمل الكاملة.</p>
      </div>
    </div>

    <section class="section-tight">
      <div class="container" style="display:grid;gap:1.5rem;">
        <div class="shop-toolbar" style="margin-bottom:0;">
          <form id="orders-search-form" style="display:flex;gap:0.55rem;flex:1;min-width:250px;">
            <input id="orders-search-input" class="input" type="search" placeholder="ابحث برقم الطلب (MDR-2026-1001) أو الاسم أو البريد..." />
            <button type="submit" class="btn btn-primary btn-sm">بحث</button>
          </form>
          <select id="orders-status-filter" class="select sort-select">
            <option value="all">جميع الحالات</option>
            <option value="pending">بانتظار الدفع</option>
            <option value="confirmed">تم التأكيد</option>
            <option value="processing">قيد التجهيز</option>
            <option value="shipped">تم الشحن</option>
            <option value="delivered">تم التوصيل</option>
            <option value="cancelled">ملغي</option>
          </select>
        </div>

        <div id="orders-list-wrap"><div class="spinner"></div></div>
      </div>
    </section>
  `;

  const loadOrders = async () => {
    const wrap = container.querySelector('#orders-list-wrap');
    if (!wrap) return;
    try {
      const data = await api.getOrders({ q: searchQuery, status: statusFilter });
      if (data.orders.length === 0) {
        wrap.innerHTML = `
          <div class="surface-card empty-state">
            <div class="empty-state-icon">${icon('package', 'icon-lg')}</div>
            <h3>لا توجد طلبات مطابقة</h3>
            <p>جرّب البحث بعبارة أخرى أو أنشئ طلبًا جديدًا من المتجر.</p>
            <a href="/shop" data-link class="btn btn-primary">تصفح المنتجات</a>
          </div>
        `;
        return;
      }

      wrap.innerHTML = `
        <div class="orders-table-wrap">
          <table class="orders-table">
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th>العميل</th>
                <th>التاريخ</th>
                <th>الإجمالي</th>
                <th>الدفع</th>
                <th>الحالة</th>
                <th>تحديث سريع</th>
              </tr>
            </thead>
            <tbody>
              ${data.orders
                .map((o) => {
                  const st = ORDER_STATUS_META[o.status] || { label: o.status, badge: 'badge-soft' };
                  const pm = PAYMENT_STATUS_META[o.payment?.status] || { label: o.payment?.status, badge: 'badge-soft' };
                  return `
                    <tr>
                      <td>
                        <a href="/orders/${escapeHtml(o.orderNumber)}" data-link style="font-weight:700;color:var(--accent);text-decoration:underline;text-underline-offset:3px;" class="num">
                          ${escapeHtml(o.orderNumber)}
                        </a>
                      </td>
                      <td>
                        <div style="font-weight:600;">${escapeHtml(o.customer.fullName)}</div>
                        <div style="font-size:0.78rem;color:var(--ink-muted);" dir="ltr">${escapeHtml(o.customer.city)}</div>
                      </td>
                      <td style="font-size:0.84rem;color:var(--ink-secondary);">${formatDate(o.createdAt)}</td>
                      <td><strong class="price">${formatMoney(o.pricing.total, o.pricing.currency)}</strong></td>
                      <td>
                        <div style="display:grid;gap:0.25rem;">
                          <span style="font-size:0.8rem;">${escapeHtml(PAYMENT_METHOD_LABELS[o.payment?.method] || o.payment?.method)}</span>
                          <span class="badge ${pm.badge}" style="width:fit-content;">${pm.label}</span>
                        </div>
                      </td>
                      <td><span class="badge ${st.badge}">${st.label}</span></td>
                      <td>
                        <select class="select" data-order-status="${escapeHtml(o.orderNumber)}" style="padding:0.35rem 0.6rem;font-size:0.82rem;min-width:130px;">
                          ${['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
                            .map(
                              (k) =>
                                `<option value="${k}" ${o.status === k ? 'selected' : ''}>${ORDER_STATUS_META[k].label}</option>`
                            )
                            .join('')}
                        </select>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;

      wrap.querySelectorAll('[data-order-status]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          try {
            await api.updateOrderStatus(sel.dataset.orderStatus, sel.value);
            showToast(`تم تحديث حالة الطلب ${sel.dataset.orderStatus}`, 'success');
            loadOrders();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      wrap.innerHTML = `<div class="surface-card empty-state"><p>${escapeHtml(err.message)}</p></div>`;
    }
  };

  container.querySelector('#orders-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    searchQuery = container.querySelector('#orders-search-input').value.trim();
    loadOrders();
  });

  container.querySelector('#orders-status-filter')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    loadOrders();
  });

  await loadOrders();
}

/* ==========================================================================
   7. Order Confirmation & Printable Detail Page (/orders/:orderNumber)
   ========================================================================== */
export async function renderOrderDetailPage(container, orderNumber) {
  container.innerHTML = `<div class="container section-tight"><div class="spinner"></div></div>`;

  let order;
  try {
    const data = await api.getOrder(orderNumber);
    order = data.order;
  } catch {
    setMeta('الطلب غير موجود — مَدَار');
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          <div class="empty-state-icon">${icon('package', 'icon-lg')}</div>
          <h3>لم نعثر على الطلب رقم <span class="num">${escapeHtml(orderNumber)}</span></h3>
          <a href="/orders" data-link class="btn btn-primary">العودة لسجل الطلبات</a>
        </div>
      </div>
    `;
    return;
  }

  setMeta(`الطلب ${order.orderNumber} — مَدَار`);

  const draw = () => {
    const st = ORDER_STATUS_META[order.status] || { label: order.status, badge: 'badge-soft' };
    const pm = PAYMENT_STATUS_META[order.payment?.status] || { label: order.payment?.status, badge: 'badge-soft' };
    const needsPayPalRetry =
      order.payment?.status === 'pending' &&
      (order.payment?.method === 'paypal' || order.payment?.method === 'paypal_card');

    container.innerHTML = `
      <section class="section-tight">
        <div class="container">
          <div class="no-print" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.25rem;">
            <a href="/orders" data-link class="btn btn-ghost">${icon('arrowRight', 'icon-sm')} العودة لجميع الطلبات</a>
            <button type="button" class="btn btn-secondary" id="print-invoice-btn">
              ${icon('printer', 'icon-sm')} طباعة الفاتورة
            </button>
          </div>

          <div class="confirmation-hero">
            <div class="confirmation-icon">${icon('checkCircle', 'icon-lg')}</div>
            <h1 style="font-size:clamp(1.5rem,2.8vw,2.1rem);font-weight:700;margin-bottom:0.4rem;">
              ${order.payment?.status === 'paid' ? 'تم استلام طلبك وتأكيد الدفع بنجاح' : 'تم تسجيل طلبك في متجر مَدَار'}
            </h1>
            <p style="color:var(--ink-secondary);font-size:0.98rem;">
              رقم الطلب: <strong class="num" style="color:var(--accent);">${escapeHtml(order.orderNumber)}</strong>
              · تاريخ الإنشاء: ${formatDate(order.createdAt)}
            </p>
            <div style="margin-top:0.85rem;display:flex;justify-content:center;gap:0.5rem;flex-wrap:wrap;">
              <span class="badge ${st.badge}">${st.label}</span>
              <span class="badge ${pm.badge}">حالة الدفع: ${pm.label}</span>
            </div>

            ${renderOrderTimeline(order.status)}

            ${
              needsPayPalRetry
                ? `
              <div class="no-print" style="margin-top:1.5rem;">
                <button type="button" id="retry-paypal-btn" class="btn btn-paypal btn-lg">
                  ${icon('lock', 'icon-sm')} إتمام الدفع عبر PayPal الآن (${formatMoney(order.pricing.total, order.pricing.currency)})
                </button>
              </div>
            `
                : ''
            }
          </div>

          <div class="two-col-layout">
            <div class="surface-card" style="display:grid;gap:1.1rem;">
              <h2 style="font-size:1.12rem;font-weight:700;">المنتجات المطلوبة</h2>
              ${order.items
                .map(
                  (item) => `
                <div style="display:grid;grid-template-columns:68px minmax(0,1fr) auto;gap:0.9rem;align-items:center;padding-bottom:0.85rem;border-bottom:1px solid var(--border-light);">
                  <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" style="width:68px;height:68px;border-radius:8px;object-fit:cover;background:var(--bg-product);" />
                  <div>
                    <a href="/product/${escapeHtml(item.slug)}" data-link style="font-weight:600;">${escapeHtml(item.name)}</a>
                    <div style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(item.variantLabel)} · الكمية: <span class="num">${item.quantity}</span></div>
                    <div style="font-size:0.78rem;color:var(--ink-muted);">سعر القطعة: <span class="price">${formatMoney(item.unitPrice, order.pricing.currency)}</span></div>
                  </div>
                  <strong class="price">${formatMoney(item.lineTotal, order.pricing.currency)}</strong>
                </div>
              `
                )
                .join('')}

              <div style="display:grid;gap:0.5rem;">
                <div class="summary-row"><span>المجموع الفرعي</span><span class="price">${formatMoney(order.pricing.subtotal, order.pricing.currency)}</span></div>
                ${order.pricing.discount > 0 ? `<div class="summary-row discount"><span>الخصم (${escapeHtml(order.promoCode || '')})</span><span class="price">-${formatMoney(order.pricing.discount, order.pricing.currency)}</span></div>` : ''}
                <div class="summary-row"><span>الشحن (${escapeHtml(order.shippingMethodLabel)})</span><span>${order.pricing.shippingFee === 0 ? 'مجاني' : formatMoney(order.pricing.shippingFee, order.pricing.currency)}</span></div>
                <div class="summary-row total"><span>الإجمالي</span><span class="price">${formatMoney(order.pricing.total, order.pricing.currency)}</span></div>
              </div>
            </div>

            <div style="display:grid;gap:1.25rem;">
              <div class="surface-card" style="display:grid;gap:0.55rem;font-size:0.92rem;">
                <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:0.25rem;">بيانات التوصيل</h3>
                <div><strong>${escapeHtml(order.customer.fullName)}</strong></div>
                <div style="color:var(--ink-secondary);">${escapeHtml(order.customer.address)}</div>
                <div style="color:var(--ink-secondary);">${escapeHtml(order.customer.city)} — ${escapeHtml(order.customer.country)} ${order.customer.postalCode ? `(${escapeHtml(order.customer.postalCode)})` : ''}</div>
                <div style="color:var(--ink-secondary);" dir="ltr">${escapeHtml(order.customer.phone)}</div>
                <div style="color:var(--ink-secondary);" dir="ltr">${escapeHtml(order.customer.email)}</div>
                ${order.customer.notes ? `<div style="margin-top:0.35rem;padding-top:0.5rem;border-top:1px dashed var(--border-light);color:var(--ink-muted);font-size:0.86rem;">ملاحظة: ${escapeHtml(order.customer.notes)}</div>` : ''}
              </div>

              <div class="surface-card" style="display:grid;gap:0.55rem;font-size:0.9rem;">
                <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:0.25rem;">تفاصيل الدفع</h3>
                <div class="summary-row"><span>الوسيلة</span><strong>${escapeHtml(PAYMENT_METHOD_LABELS[order.payment?.method] || order.payment?.method)}</strong></div>
                <div class="summary-row"><span>الحالة</span><span class="badge ${pm.badge}">${pm.label}</span></div>
                ${order.payment?.paypalOrderId ? `<div class="summary-row"><span>معرّف PayPal</span><span class="num" style="font-size:0.8rem;">${escapeHtml(order.payment.paypalOrderId)}</span></div>` : ''}
                ${order.payment?.transactionId ? `<div class="summary-row"><span>رقم العملية</span><span class="num" style="font-size:0.8rem;">${escapeHtml(order.payment.transactionId)}</span></div>` : ''}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#print-invoice-btn')?.addEventListener('click', () => window.print());
    container.querySelector('#retry-paypal-btn')?.addEventListener('click', async () => {
      try {
        const result = await launchPayPalCheckout(order);
        if (result?.order) {
          order = result.order;
          showToast('تم إتمام الدفع عبر PayPal بنجاح!', 'success');
          draw();
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  };

  draw();
}

/* ==========================================================================
   8. Wishlist Page (/wishlist)
   ========================================================================== */
export function renderWishlistPage(container) {
  setMeta('قائمة المفضلة — مَدَار');
  const items = state.products.filter((p) => state.wishlist.includes(p.id));

  container.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <nav class="breadcrumbs"><a href="/" data-link>الرئيسية</a><span>/</span><span>المفضلة</span></nav>
        <h1>قائمة المفضلة</h1>
        <p>المنتجات التي قمت بحفظها للرجوع إليها لاحقًا.</p>
      </div>
    </div>
    <section class="section-tight">
      <div class="container">
        ${
          items.length === 0
            ? `
          <div class="empty-state">
            <div class="empty-state-icon">${icon('heart', 'icon-lg')}</div>
            <h3>قائمة المفضلة فارغة</h3>
            <p>اضغط على أيقونة القلب بجانب أي منتج لحفظه هنا.</p>
            <a href="/shop" data-link class="btn btn-primary">تصفح المتجر</a>
          </div>
        `
            : `<div class="products-grid">${items.map((p) => renderProductCard(p)).join('')}</div>`
        }
      </div>
    </section>
  `;
}

/* ==========================================================================
   9. About & Contact Page (/about)
   ========================================================================== */
export function renderAboutPage(container) {
  setMeta('عن مَدَار والتواصل — مَدَار');

  container.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <nav class="breadcrumbs"><a href="/" data-link>الرئيسية</a><span>/</span><span>عن مَدَار</span></nav>
        <h1>عن متجر مَدَار</h1>
        <p>نؤمن بأن الأشياء اليومية الجيدة تصنع فارقًا هادئًا وحقيقيًا في جودة حياتنا وعملنا.</p>
      </div>
    </div>

    <section class="section-tight">
      <div class="container two-col-layout">
        <div style="display:grid;gap:1.5rem;">
          <div class="surface-card" style="display:grid;gap:0.85rem;">
            <h2 style="font-size:1.3rem;font-weight:700;">قصتنا وفلسفة الاختيار</h2>
            <p style="color:var(--ink-secondary);line-height:1.85;">
              انطلق متجر مَدَار بهدف واحد واضح: تقديم منتجات مادية مصممة بعناية تجمع بين المتانة، البساطة البصرية، وسهولة الاستخدام اليومي. كل قطعة في كتالوجنا تُختبر من حيث جودة الخامات وتجربة الاستخدام قبل وصولها إليك.
            </p>
            <p style="color:var(--ink-secondary);line-height:1.85;">
              تم بناء هذا المتجر ببنية برمجية حديثة جاهزة للتوسع، مع فصل كامل لطبقة الدفع لتفعيل <strong>PayPal Checkout API v2</strong> بسهولة بمجرد إضافة مفاتيح API في ملف البيئة.
            </p>
          </div>

          <div class="surface-card">
            <h2 style="font-size:1.2rem;font-weight:700;margin-bottom:0.85rem;">الأسئلة الشائعة</h2>
            <div class="accordion-group">
              <div class="accordion-item open">
                <button type="button" class="accordion-trigger">كم تستغرق مدة الشحن؟ ${icon('chevronDown', 'icon-sm')}</button>
                <div class="accordion-panel">يصل الشحن القياسي خلال 3–5 أيام عمل (مجاني فوق 100$)، بينما يصل الشحن السريع خلال 24–48 ساعة.</div>
              </div>
              <div class="accordion-item">
                <button type="button" class="accordion-trigger">ما هي كوبونات الخصم التجريبية المتاحة الآن؟ ${icon('chevronDown', 'icon-sm')}</button>
                <div class="accordion-panel">يمكنك تجربة <code>MADAR10</code> (خصم 10% فوق 40$)، أو <code>WELCOME15</code> (خصم 15% فوق 80$)، أو <code>SAVE20</code> (خصم 20$ فوق 150$).</div>
              </div>
              <div class="accordion-item">
                <button type="button" class="accordion-trigger">كيف أربط PayPal Checkout API الحقيقي؟ ${icon('chevronDown', 'icon-sm')}</button>
                <div class="accordion-panel">بكل بساطة أضف <code>PAYPAL_CLIENT_ID</code> و <code>PAYPAL_CLIENT_SECRET</code> و <code>PAYPAL_MODE=sandbox</code> (أو <code>live</code>) داخل ملف <code>.env</code> وأعد تشغيل الخادم.</div>
              </div>
            </div>
          </div>
        </div>

        <form id="contact-form" class="surface-card sticky-summary" style="display:grid;gap:1rem;">
          <h2 style="font-size:1.2rem;font-weight:700;">تواصل معنا</h2>
          <div class="field">
            <label for="ct-name">الاسم</label>
            <input id="ct-name" class="input" type="text" required placeholder="اسمك الكامل" />
          </div>
          <div class="field">
            <label for="ct-email">البريد الإلكتروني</label>
            <input id="ct-email" class="input" type="email" dir="ltr" required placeholder="name@example.com" />
          </div>
          <div class="field">
            <label for="ct-subject">الموضوع</label>
            <input id="ct-subject" class="input" type="text" placeholder="استفسار عن طلب أو منتج" />
          </div>
          <div class="field">
            <label for="ct-message">الرسالة</label>
            <textarea id="ct-message" class="textarea" required placeholder="اكتب رسالتك هنا..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block">إرسال الرسالة</button>
        </form>
      </div>
    </section>
  `;

  container.querySelectorAll('.accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => trigger.closest('.accordion-item')?.classList.toggle('open'));
  });

  container.querySelector('#contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.currentTarget.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = await api.sendContactMessage({
        name: container.querySelector('#ct-name').value.trim(),
        email: container.querySelector('#ct-email').value.trim(),
        subject: container.querySelector('#ct-subject').value.trim(),
        message: container.querySelector('#ct-message').value.trim(),
      });
      showToast(res.message, 'success');
      e.currentTarget.reset();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}
