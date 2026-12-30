require('dotenv').config();

const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  appBaseUrl: (process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  currency: (process.env.PAYPAL_CURRENCY || 'USD').toUpperCase(),
  shipping: {
    freeThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 100),
    standardFee: Number(process.env.STANDARD_SHIPPING_FEE ?? 10),
    expressFee: Number(process.env.EXPRESS_SHIPPING_FEE ?? 20),
  },
  paypal: {
    clientId: (process.env.PAYPAL_CLIENT_ID || '').trim(),
    clientSecret: (process.env.PAYPAL_CLIENT_SECRET || '').trim(),
    requestedMode: (process.env.PAYPAL_MODE || 'sandbox_mock').trim().toLowerCase(),
  },
};

function getPayPalMode() {
  const { clientId, clientSecret, requestedMode } = config.paypal;
  if (!clientId || !clientSecret) {
    return 'sandbox_mock';
  }
  if (requestedMode === 'live') return 'live';
  if (requestedMode === 'sandbox') return 'sandbox';
  return 'sandbox_mock';
}

function getPayPalApiBase() {
  return getPayPalMode() === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

module.exports = {
  config,
  getPayPalMode,
  getPayPalApiBase,
};
