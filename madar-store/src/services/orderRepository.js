const crypto = require('crypto');
const { readJson, writeJson } = require('../utils/jsonStore');

const ORDERS_FILE = 'orders.json';
const VALID_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

function getAllOrders() {
  const orders = readJson(ORDERS_FILE, []);
  return [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getOrderByNumber(orderNumber) {
  const target = String(orderNumber || '').trim().toUpperCase();
  return getAllOrders().find((o) => o.orderNumber.toUpperCase() === target) || null;
}

function findOrdersByQuery(q) {
  const query = String(q || '').trim().toLowerCase();
  if (!query) return getAllOrders();
  return getAllOrders().filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(query) ||
      o.customer.email.toLowerCase().includes(query) ||
      o.customer.fullName.toLowerCase().includes(query) ||
      o.customer.phone.toLowerCase().includes(query)
  );
}

function generateOrderNumber(existingOrders) {
  const year = new Date().getFullYear();
  let maxSeq = 1000;
  for (const order of existingOrders) {
    const match = /MDR-\d{4}-(\d+)/.exec(order.orderNumber || '');
    if (match) {
      const seq = Number(match[1]);
      if (seq > maxSeq) maxSeq = seq;
    }
  }
  return `MDR-${year}-${maxSeq + 1}`;
}

function createOrder(orderPayload) {
  const orders = readJson(ORDERS_FILE, []);
  const now = new Date().toISOString();
  const orderNumber = generateOrderNumber(orders);

  const order = {
    id: `ord-${crypto.randomBytes(6).toString('hex')}`,
    orderNumber,
    createdAt: now,
    updatedAt: now,
    status: orderPayload.status || (orderPayload.payment?.status === 'paid' ? 'confirmed' : 'pending'),
    customer: orderPayload.customer,
    items: orderPayload.items,
    shippingMethod: orderPayload.shippingMethod,
    shippingMethodLabel: orderPayload.shippingMethodLabel,
    promoCode: orderPayload.promoCode || null,
    pricing: orderPayload.pricing,
    payment: orderPayload.payment,
  };

  orders.unshift(order);
  writeJson(ORDERS_FILE, orders);
  return order;
}

function updateOrderStatus(orderNumber, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('حالة الطلب غير صالحة');
  }
  const orders = readJson(ORDERS_FILE, []);
  const target = String(orderNumber || '').trim().toUpperCase();
  const idx = orders.findIndex((o) => o.orderNumber.toUpperCase() === target);
  if (idx === -1) return null;

  orders[idx].status = status;
  orders[idx].updatedAt = new Date().toISOString();
  if (status === 'delivered' && orders[idx].payment?.method === 'cod') {
    orders[idx].payment.status = 'paid';
    orders[idx].payment.paidAt = orders[idx].payment.paidAt || new Date().toISOString();
  }
  writeJson(ORDERS_FILE, orders);
  return orders[idx];
}

function attachPayPalCapture(orderNumber, captureResult) {
  const orders = readJson(ORDERS_FILE, []);
  const target = String(orderNumber || '').trim().toUpperCase();
  const idx = orders.findIndex((o) => o.orderNumber.toUpperCase() === target);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  orders[idx].payment = {
    ...orders[idx].payment,
    provider: 'paypal',
    mode: captureResult.mode,
    status: 'paid',
    paypalOrderId: captureResult.paypalOrderId,
    transactionId: captureResult.transactionId,
    payerEmail: captureResult.payerEmail || orders[idx].customer?.email || null,
    paidAt: now,
  };
  if (orders[idx].status === 'pending') {
    orders[idx].status = 'confirmed';
  }
  orders[idx].updatedAt = now;
  writeJson(ORDERS_FILE, orders);
  return orders[idx];
}

module.exports = {
  VALID_STATUSES,
  getAllOrders,
  getOrderByNumber,
  findOrdersByQuery,
  createOrder,
  updateOrderStatus,
  attachPayPalCapture,
};
