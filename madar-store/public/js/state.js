import { icon } from './icons.js';

const CART_KEY = 'madar_cart_v1';
const WISHLIST_KEY = 'madar_wishlist_v1';
const PROMO_KEY = 'madar_promo_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const listeners = new Set();

export const state = {
  config: {
    storeName: 'مَدَار',
    currency: 'USD',
    shipping: { freeThreshold: 100, standardFee: 10, expressFee: 20 },
    paypal: { mode: 'sandbox_mock', readyForLiveApi: false, clientId: null, sdkUrl: null },
  },
  products: [],
  categories: [],
  cart: loadJson(CART_KEY, []), // [{ productId, slug, name, image, variantId, variantLabel, unitPrice, quantity, stock }]
  wishlist: loadJson(WISHLIST_KEY, []), // [productId]
  promoCode: loadJson(PROMO_KEY, ''),
  shippingMethod: 'standard',
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(event = 'update') {
  saveJson(CART_KEY, state.cart);
  saveJson(WISHLIST_KEY, state.wishlist);
  saveJson(PROMO_KEY, state.promoCode);
  listeners.forEach((fn) => fn(event, state));
}

export function formatMoney(amount, currency = state.config.currency) {
  const value = Number(amount) || 0;
  const formatted = Number.isInteger(value) ? value.toString() : value.toFixed(2);
  return currency === 'USD' ? `$${formatted}` : `${formatted} ${currency}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getCartCount() {
  return state.cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal() {
  return Math.round(
    state.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100
  ) / 100;
}

export function addToCart(product, variant = null, quantity = 1) {
  const chosenVariant =
    variant ||
    (product.variants && product.variants[0]) || { id: 'default', label: 'قياسي', priceDelta: 0 };

  const unitPrice = Number(product.price) + (Number(chosenVariant.priceDelta) || 0);
  const existing = state.cart.find(
    (item) => item.productId === product.id && item.variantId === chosenVariant.id
  );

  if (existing) {
    const nextQty = Math.min(product.stock || 99, existing.quantity + quantity);
    if (nextQty === existing.quantity) {
      showToast(`وصلت للحد الأقصى المتوفر من ${product.shortName || product.name}`, 'error');
      return false;
    }
    existing.quantity = nextQty;
  } else {
    if ((product.stock ?? 0) < 1) {
      showToast('عذرًا، هذا المنتج غير متوفر حاليًا', 'error');
      return false;
    }
    state.cart.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0],
      variantId: chosenVariant.id,
      variantLabel: chosenVariant.label,
      unitPrice,
      quantity: Math.min(product.stock || 99, Math.max(1, quantity)),
      stock: product.stock || 99,
    });
  }

  emit('cart-add');
  showToast(`تمت إضافة "${product.shortName || product.name}" إلى السلة`, 'success');
  return true;
}

export function updateCartQty(productId, variantId, delta) {
  const idx = state.cart.findIndex(
    (item) => item.productId === productId && item.variantId === variantId
  );
  if (idx === -1) return;

  const next = state.cart[idx].quantity + delta;
  if (next <= 0) {
    state.cart.splice(idx, 1);
  } else {
    const max = state.cart[idx].stock || 99;
    state.cart[idx].quantity = Math.min(max, next);
  }
  emit('cart-update');
}

export function removeFromCart(productId, variantId) {
  state.cart = state.cart.filter(
    (item) => !(item.productId === productId && item.variantId === variantId)
  );
  emit('cart-update');
}

export function clearCart() {
  state.cart = [];
  state.promoCode = '';
  emit('cart-clear');
}

export function setPromoCode(code) {
  state.promoCode = String(code || '').trim().toUpperCase();
  emit('promo-update');
}

export function setShippingMethod(method) {
  state.shippingMethod = method === 'express' ? 'express' : 'standard';
  emit('shipping-update');
}

export function isWishlisted(productId) {
  return state.wishlist.includes(productId);
}

export function toggleWishlist(productId, productName = 'المنتج') {
  if (state.wishlist.includes(productId)) {
    state.wishlist = state.wishlist.filter((id) => id !== productId);
    showToast(`تمت إزالة ${productName} من المفضلة`);
  } else {
    state.wishlist.push(productId);
    showToast(`تمت إضافة ${productName} إلى المفضلة`, 'success');
  }
  emit('wishlist-update');
}

export function showToast(message, type = 'default') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${type === 'success' ? icon('checkCircle', 'icon-sm') : ''}${escapeHtml(message)}`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 220ms ease';
    setTimeout(() => el.remove(), 240);
  }, 3000);
}

export const ORDER_STATUS_META = {
  pending: { label: 'بانتظار الدفع', badge: 'badge-warning', step: 0 },
  confirmed: { label: 'تم تأكيد الطلب', badge: 'badge-accent', step: 1 },
  processing: { label: 'قيد التجهيز', badge: 'badge-paypal', step: 2 },
  shipped: { label: 'تم الشحن', badge: 'badge-clay', step: 3 },
  delivered: { label: 'تم التوصيل', badge: 'badge-success', step: 4 },
  cancelled: { label: 'ملغي', badge: 'badge-danger', step: -1 },
};

export const PAYMENT_METHOD_LABELS = {
  paypal: 'PayPal',
  paypal_card: 'بطاقة بنكية (PayPal)',
  cod: 'الدفع عند الاستلام',
};

export const PAYMENT_STATUS_META = {
  paid: { label: 'مدفوع', badge: 'badge-success' },
  pending: { label: 'قيد الانتظار', badge: 'badge-warning' },
  failed: { label: 'فشل الدفع', badge: 'badge-danger' },
};
