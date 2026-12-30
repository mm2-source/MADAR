async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى');
    err.status = res.status;
    err.fieldErrors = data.fieldErrors || null;
    throw err;
  }
  return data;
}

export const api = {
  getConfig: () => request('/api/config'),

  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/products${suffix}`);
  },

  getProduct: (slug) => request(`/api/products/${encodeURIComponent(slug)}`),

  addReview: (slug, payload) =>
    request(`/api/products/${encodeURIComponent(slug)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  quoteCart: (payload) =>
    request('/api/cart/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createOrder: (payload) =>
    request('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/orders${suffix}`);
  },

  getOrder: (orderNumber) => request(`/api/orders/${encodeURIComponent(orderNumber)}`),

  updateOrderStatus: (orderNumber, status) =>
    request(`/api/orders/${encodeURIComponent(orderNumber)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  createPayPalOrder: (orderNumber) =>
    request('/api/payments/paypal/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderNumber }),
    }),

  capturePayPalOrder: (payload) =>
    request('/api/payments/paypal/capture-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  subscribeNewsletter: (email) =>
    request('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  sendContactMessage: (payload) =>
    request('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
