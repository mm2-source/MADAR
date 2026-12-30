const crypto = require('crypto');
const { config, getPayPalMode, getPayPalApiBase } = require('../config/env');

let cachedToken = null;
let cachedTokenExpiry = 0;

/**
 * Returns public client configuration without ever exposing PAYPAL_CLIENT_SECRET.
 */
function getPublicPayPalConfig() {
  const mode = getPayPalMode();
  return {
    mode, // 'sandbox_mock' | 'sandbox' | 'live'
    readyForLiveApi: mode !== 'sandbox_mock',
    clientId: mode !== 'sandbox_mock' ? config.paypal.clientId : null,
    currency: config.currency,
    sdkUrl:
      mode !== 'sandbox_mock'
        ? `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(config.paypal.clientId)}&currency=${encodeURIComponent(config.currency)}&intent=capture`
        : null,
  };
}

/**
 * Fetches and caches an OAuth2 access token from PayPal REST API.
 */
async function getAccessToken() {
  const mode = getPayPalMode();
  if (mode === 'sandbox_mock') {
    throw new Error('PayPal live/sandbox credentials are not configured; running in sandbox_mock mode.');
  }

  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiry - 60_000) {
    return cachedToken;
  }

  const credentials = Buffer.from(
    `${config.paypal.clientId}:${config.paypal.clientSecret}`
  ).toString('base64');

  const response = await fetch(`${getPayPalApiBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || 'فشل المصادقة مع PayPal API');
  }

  cachedToken = data.access_token;
  cachedTokenExpiry = now + (Number(data.expires_in) || 3200) * 1000;
  return cachedToken;
}

/**
 * Creates a PayPal Checkout v2 order (real API when credentials exist, mock otherwise).
 * @param {object} params
 * @param {string} params.referenceOrderNumber - Store order number (e.g., MDR-2026-1003)
 * @param {object} params.pricing - Server-computed pricing breakdown
 * @param {Array} params.items - Server-verified cart line items
 */
async function createPayPalOrder({ referenceOrderNumber, pricing, items }) {
  const mode = getPayPalMode();
  const currency = pricing.currency || config.currency;

  if (mode === 'sandbox_mock') {
    const mockId = `PAYPAL-MOCK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return {
      mode: 'sandbox_mock',
      paypalOrderId: mockId,
      status: 'CREATED',
      referenceOrderNumber,
      amount: pricing.total.toFixed(2),
      currency,
      approvalUrl: null,
      note: 'وضع المحاكاة التجريبية مفعل — أضف PAYPAL_CLIENT_ID و PAYPAL_CLIENT_SECRET في ملف .env للتبديل التلقائي إلى بوابة PayPal الحقيقية.',
    };
  }

  const accessToken = await getAccessToken();

  const itemTotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const payload = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: referenceOrderNumber,
        invoice_id: referenceOrderNumber,
        description: `طلب متجر مَدَار رقم ${referenceOrderNumber}`,
        amount: {
          currency_code: currency,
          value: pricing.total.toFixed(2),
          breakdown: {
            item_total: { currency_code: currency, value: itemTotal.toFixed(2) },
            shipping: { currency_code: currency, value: pricing.shippingFee.toFixed(2) },
            discount: { currency_code: currency, value: pricing.discount.toFixed(2) },
          },
        },
        items: items.map((item) => ({
          name: item.name.slice(0, 120),
          sku: item.sku,
          quantity: String(item.quantity),
          unit_amount: {
            currency_code: currency,
            value: item.unitPrice.toFixed(2),
          },
          category: 'PHYSICAL_GOODS',
        })),
      },
    ],
    application_context: {
      brand_name: 'مَدَار — MADAR',
      landing_page: 'BILLING',
      user_action: 'PAY_NOW',
      shipping_preference: 'NO_SHIPPING',
      return_url: `${config.appBaseUrl}/orders/${referenceOrderNumber}`,
      cancel_url: `${config.appBaseUrl}/checkout`,
    },
  };

  const response = await fetch(`${getPayPalApiBase()}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'تعذر إنشاء طلب الدفع لدى PayPal');
  }

  const approvalLink = (data.links || []).find((l) => l.rel === 'approve')?.href || null;

  return {
    mode,
    paypalOrderId: data.id,
    status: data.status,
    referenceOrderNumber,
    amount: pricing.total.toFixed(2),
    currency,
    approvalUrl: approvalLink,
  };
}

/**
 * Captures a previously approved PayPal Checkout v2 order.
 */
async function capturePayPalOrder({ paypalOrderId, payerEmail = null }) {
  const mode = getPayPalMode();

  if (mode === 'sandbox_mock') {
    const txnId = `TXN-MDR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return {
      mode: 'sandbox_mock',
      paypalOrderId,
      transactionId: txnId,
      status: 'COMPLETED',
      payerEmail: payerEmail || 'sandbox-buyer@example.com',
      raw: { mock: true },
    };
  }

  const accessToken = await getAccessToken();
  const response = await fetch(
    `${getPayPalApiBase()}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
    }
  );

  const data = await response.json();
  if (!response.ok || data.status !== 'COMPLETED') {
    throw new Error(data.message || 'تعذر إتمام تحصيل الدفعة من PayPal');
  }

  const capture =
    data.purchase_units?.[0]?.payments?.captures?.[0] || {};

  return {
    mode,
    paypalOrderId: data.id,
    transactionId: capture.id || data.id,
    status: data.status,
    payerEmail: data.payer?.email_address || payerEmail,
    raw: data,
  };
}

module.exports = {
  getPublicPayPalConfig,
  getAccessToken,
  createPayPalOrder,
  capturePayPalOrder,
};
