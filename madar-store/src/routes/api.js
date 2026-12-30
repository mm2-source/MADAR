const express = require('express');
const { config } = require('../config/env');
const {
  queryProducts,
  getProductBySlug,
  getCategoriesSummary,
  addReview,
  decrementStock,
} = require('../services/productRepository');
const {
  VALID_STATUSES,
  findOrdersByQuery,
  getOrderByNumber,
  createOrder,
  updateOrderStatus,
  attachPayPalCapture,
} = require('../services/orderRepository');
const { calculateCartPricing } = require('../services/pricingService');
const {
  getPublicPayPalConfig,
  createPayPalOrder,
  capturePayPalOrder,
} = require('../services/paypalService');
const { readJson, writeJson } = require('../utils/jsonStore');

const router = express.Router();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function validateCustomer(customer = {}) {
  const errors = {};
  const clean = {
    fullName: String(customer.fullName || '').trim(),
    email: String(customer.email || '').trim(),
    phone: String(customer.phone || '').trim(),
    country: String(customer.country || '').trim(),
    city: String(customer.city || '').trim(),
    address: String(customer.address || '').trim(),
    postalCode: String(customer.postalCode || '').trim(),
    notes: String(customer.notes || '').trim(),
  };

  if (clean.fullName.length < 3) errors.fullName = 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل)';
  if (!isValidEmail(clean.email)) errors.email = 'يرجى إدخال بريد إلكتروني صحيح';
  if (clean.phone.replace(/\D/g, '').length < 8) errors.phone = 'يرجى إدخال رقم هاتف صحيح';
  if (!clean.country) errors.country = 'يرجى اختيار الدولة';
  if (clean.city.length < 2) errors.city = 'يرجى إدخال المدينة';
  if (clean.address.length < 5) errors.address = 'يرجى إدخال العنوان التفصيلي';

  return { valid: Object.keys(errors).length === 0, errors, customer: clean };
}

/* Public configuration */
router.get('/config', (req, res) => {
  res.json({
    storeName: 'مَدَار',
    currency: config.currency,
    shipping: config.shipping,
    paypal: getPublicPayPalConfig(),
    validOrderStatuses: VALID_STATUSES,
  });
});

/* Products */
router.get('/products', (req, res) => {
  const { category, search, sort, featured, inStock, maxPrice } = req.query;
  const products = queryProducts({ category, search, sort, featured, inStock, maxPrice });
  res.json({
    products,
    total: products.length,
    categories: getCategoriesSummary(),
  });
});

router.get('/products/:slug', (req, res) => {
  const product = getProductBySlug(req.params.slug);
  if (!product) {
    return res.status(404).json({ error: 'المنتج غير موجود' });
  }
  const related = queryProducts({ category: product.category })
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  if (related.length < 3) {
    const extras = queryProducts({ sort: 'featured' }).filter(
      (p) => p.id !== product.id && !related.some((r) => r.id === p.id)
    );
    related.push(...extras.slice(0, 3 - related.length));
  }

  return res.json({ product, related });
});

router.post('/products/:slug/reviews', (req, res) => {
  const { author, rating, comment } = req.body || {};
  if (!author || String(author).trim().length < 2) {
    return res.status(400).json({ error: 'يرجى كتابة اسمك' });
  }
  if (!comment || String(comment).trim().length < 5) {
    return res.status(400).json({ error: 'يرجى كتابة تعليق لا يقل عن 5 أحرف' });
  }
  const result = addReview(req.params.slug, { author, rating, comment });
  if (!result) {
    return res.status(404).json({ error: 'المنتج غير موجود' });
  }
  return res.status(201).json(result);
});

/* Server-authoritative cart pricing */
router.post('/cart/quote', (req, res) => {
  try {
    const quote = calculateCartPricing(req.body || {});
    return res.json(quote);
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

/* Orders */
router.get('/orders', (req, res) => {
  const { q, status } = req.query;
  let orders = findOrdersByQuery(q);
  if (status && status !== 'all') {
    orders = orders.filter((o) => o.status === status);
  }
  return res.json({ orders, total: orders.length });
});

router.get('/orders/:orderNumber', (req, res) => {
  const order = getOrderByNumber(req.params.orderNumber);
  if (!order) {
    return res.status(404).json({ error: 'لم يتم العثور على الطلب بهذا الرقم' });
  }
  return res.json({ order });
});

router.post('/orders', (req, res) => {
  try {
    const { customer, items, shippingMethod, promoCode, paymentMethod } = req.body || {};
    const check = validateCustomer(customer);
    if (!check.valid) {
      return res.status(400).json({
        error: 'يرجى التحقق من بيانات الشحن المطلوبة',
        fieldErrors: check.errors,
      });
    }

    const allowedPayments = ['paypal', 'paypal_card', 'cod'];
    const method = allowedPayments.includes(paymentMethod) ? paymentMethod : 'cod';

    const quote = calculateCartPricing({ items, shippingMethod, promoCode });
    const paypalConfig = getPublicPayPalConfig();

    const order = createOrder({
      customer: check.customer,
      items: quote.items,
      shippingMethod: quote.shippingMethod,
      shippingMethodLabel: quote.shippingMethodLabel,
      promoCode: quote.promoCode,
      pricing: {
        currency: quote.pricing.currency,
        subtotal: quote.pricing.subtotal,
        discount: quote.pricing.discount,
        shippingFee: quote.pricing.shippingFee,
        total: quote.pricing.total,
      },
      payment: {
        method,
        provider: method === 'cod' ? 'cash_on_delivery' : 'paypal',
        mode: method === 'cod' ? 'live' : paypalConfig.mode,
        status: 'pending',
        paypalOrderId: null,
        transactionId: null,
        paidAt: null,
      },
      status: method === 'cod' ? 'confirmed' : 'pending',
    });

    decrementStock(quote.items);

    return res.status(201).json({
      order,
      requiresOnlinePayment: method === 'paypal' || method === 'paypal_card',
      paypal: paypalConfig,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: err.message });
  }
});

router.patch('/orders/:orderNumber/status', (req, res) => {
  try {
    const { status } = req.body || {};
    const updated = updateOrderStatus(req.params.orderNumber, status);
    if (!updated) {
      return res.status(404).json({ error: 'الطلب غير موجود' });
    }
    return res.json({ order: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* PayPal Checkout API v2 routes */
router.post('/payments/paypal/create-order', async (req, res) => {
  try {
    const { orderNumber } = req.body || {};
    if (!orderNumber) {
      return res.status(400).json({ error: 'رقم الطلب مطلوب' });
    }
    const order = getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ error: 'الطلب غير موجود' });
    }

    const result = await createPayPalOrder({
      referenceOrderNumber: order.orderNumber,
      pricing: order.pricing,
      items: order.items,
    });

    return res.json(result);
  } catch (err) {
    console.error('[paypal/create-order]', err);
    return res.status(502).json({ error: err.message || 'تعذر بدء عملية الدفع عبر PayPal' });
  }
});

router.post('/payments/paypal/capture-order', async (req, res) => {
  try {
    const { orderNumber, paypalOrderId, payerEmail } = req.body || {};
    if (!orderNumber || !paypalOrderId) {
      return res.status(400).json({ error: 'بيانات تأكيد الدفع غير مكتملة' });
    }

    const existing = getOrderByNumber(orderNumber);
    if (!existing) {
      return res.status(404).json({ error: 'الطلب غير موجود' });
    }

    const capture = await capturePayPalOrder({
      paypalOrderId,
      payerEmail: payerEmail || existing.customer?.email,
    });

    const updatedOrder = attachPayPalCapture(orderNumber, capture);
    return res.json({
      order: updatedOrder,
      capture: {
        mode: capture.mode,
        paypalOrderId: capture.paypalOrderId,
        transactionId: capture.transactionId,
        status: capture.status,
      },
    });
  } catch (err) {
    console.error('[paypal/capture-order]', err);
    return res.status(502).json({ error: err.message || 'فشل تأكيد الدفعة عبر PayPal' });
  }
});

/* Newsletter subscription */
router.post('/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح' });
  }
  const subscribers = readJson('newsletter.json', []);
  if (subscribers.some((s) => s.email === email)) {
    return res.json({ message: 'أنت مشترك بالفعل في نشرة مَدَار — شكرًا لك!', alreadySubscribed: true });
  }
  subscribers.unshift({ email, subscribedAt: new Date().toISOString() });
  writeJson('newsletter.json', subscribers);
  return res.status(201).json({ message: 'تم اشتراكك بنجاح! استخدم كود WELCOME15 لخصم 15% على طلبك.' });
});

/* Contact form */
router.post('/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ error: 'يرجى إدخال الاسم' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح' });
  }
  if (!message || String(message).trim().length < 10) {
    return res.status(400).json({ error: 'يرجى كتابة رسالتك (10 أحرف على الأقل)' });
  }
  const messages = readJson('messages.json', []);
  messages.unshift({
    id: `msg-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim(),
    subject: String(subject || 'استفسار عام').trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  });
  writeJson('messages.json', messages);
  return res.status(201).json({ message: 'تم استلام رسالتك بنجاح! سيتواصل معك فريق مَدَار خلال 24 ساعة.' });
});

module.exports = router;
