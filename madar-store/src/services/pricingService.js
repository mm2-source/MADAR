const { config } = require('../config/env');
const { readJson } = require('../utils/jsonStore');
const { getProductById } = require('./productRepository');

const PROMO_FILE = 'promoCodes.json';

function roundMoney(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function getPromoCode(code) {
  if (!code) return null;
  const normalized = String(code).trim().toUpperCase();
  const promos = readJson(PROMO_FILE, []);
  return promos.find((p) => p.active && p.code.toUpperCase() === normalized) || null;
}

/**
 * Authoritative server-side cart calculation.
 * Never trusts unit prices or totals sent by the browser.
 */
function calculateCartPricing({ items = [], shippingMethod = 'standard', promoCode = null }) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('سلة المشتريات فارغة');
    err.statusCode = 400;
    throw err;
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const rawItem of items) {
    const product = getProductById(rawItem.productId);
    if (!product) {
      const err = new Error('أحد المنتجات في السلة غير متاح حاليًا');
      err.statusCode = 404;
      throw err;
    }

    const quantity = Math.floor(Number(rawItem.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) {
      const err = new Error(`كمية غير صالحة للمنتج: ${product.name}`);
      err.statusCode = 400;
      throw err;
    }
    if (quantity > product.stock) {
      const err = new Error(`الكمية المطلوبة من "${product.name}" تتجاوز المخزون المتوفر (${product.stock})`);
      err.statusCode = 409;
      throw err;
    }

    const variant =
      (product.variants || []).find((v) => v.id === rawItem.variantId) ||
      (product.variants || [])[0] ||
      { id: 'default', label: 'قياسي', priceDelta: 0 };

    const unitPrice = roundMoney(product.price + (Number(variant.priceDelta) || 0));
    const lineTotal = roundMoney(unitPrice * quantity);
    subtotal = roundMoney(subtotal + lineTotal);

    normalizedItems.push({
      productId: product.id,
      sku: product.sku,
      slug: product.slug,
      name: product.name,
      image: product.images[0],
      variantId: variant.id,
      variantLabel: variant.label,
      unitPrice,
      quantity,
      lineTotal,
    });
  }

  let appliedPromo = null;
  let discount = 0;
  let promoError = null;

  if (promoCode && String(promoCode).trim()) {
    const found = getPromoCode(promoCode);
    if (!found) {
      promoError = 'كود الخصم غير صحيح أو منتهي الصلاحية';
    } else if (subtotal < found.minSubtotal) {
      promoError = `الحد الأدنى لاستخدام الكود ${found.code} هو ${found.minSubtotal}$`;
    } else {
      appliedPromo = found;
      discount =
        found.type === 'percent'
          ? roundMoney((subtotal * found.value) / 100)
          : roundMoney(Math.min(found.value, subtotal));
    }
  }

  const afterDiscount = roundMoney(Math.max(0, subtotal - discount));
  const method = shippingMethod === 'express' ? 'express' : 'standard';
  const qualifiesFreeStandard = afterDiscount >= config.shipping.freeThreshold;
  const shippingFee =
    method === 'express'
      ? config.shipping.expressFee
      : qualifiesFreeStandard
        ? 0
        : config.shipping.standardFee;

  const shippingMethodLabel =
    method === 'express'
      ? 'شحن سريع (24–48 ساعة)'
      : 'شحن قياسي (3–5 أيام عمل)';

  const total = roundMoney(afterDiscount + shippingFee);

  return {
    items: normalizedItems,
    shippingMethod: method,
    shippingMethodLabel,
    promoCode: appliedPromo ? appliedPromo.code : null,
    promoDescription: appliedPromo ? appliedPromo.description : null,
    promoError,
    pricing: {
      currency: config.currency,
      subtotal,
      discount,
      shippingFee,
      freeShippingThreshold: config.shipping.freeThreshold,
      remainingForFreeShipping: roundMoney(Math.max(0, config.shipping.freeThreshold - afterDiscount)),
      total,
    },
  };
}

module.exports = {
  roundMoney,
  getPromoCode,
  calculateCartPricing,
};
