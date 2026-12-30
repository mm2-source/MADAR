import { api } from './api.js';
import { escapeHtml, formatMoney, state } from './state.js';
import { icon } from './icons.js';

let sdkLoaded = false;

/**
 * Dynamically loads the official PayPal JS SDK when live/sandbox keys are configured.
 * Never loads external scripts in sandbox_mock mode.
 */
export function loadPayPalSdkIfConfigured() {
  const { readyForLiveApi, sdkUrl } = state.config.paypal || {};
  if (!readyForLiveApi || !sdkUrl || sdkLoaded) return Promise.resolve(false);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = sdkUrl;
    script.async = true;
    script.onload = () => {
      sdkLoaded = true;
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

/**
 * Opens an interactive PayPal Checkout modal when running in sandbox_mock mode,
 * or forwards seamlessly to the real PayPal approval URL when real credentials exist.
 * Resolves with capture response or null if cancelled.
 */
export async function launchPayPalCheckout(order) {
  const created = await api.createPayPalOrder(order.orderNumber);

  // If real PayPal API returned an approval URL, redirect buyer to PayPal
  if (created.mode !== 'sandbox_mock' && created.approvalUrl) {
    window.location.href = created.approvalUrl;
    return null;
  }

  // Interactive Sandbox Mock Flow for seamless local development & demos
  return new Promise((resolve, reject) => {
    const modal = document.getElementById('paypal-modal');
    if (!modal) {
      reject(new Error('PayPal modal element not found'));
      return;
    }

    modal.innerHTML = `
      <div class="modal-card" style="max-width:460px;">
        <div class="modal-head" style="background:#F7FAFC;">
          <div style="display:flex;align-items:center;gap:0.6rem;">
            <span style="font-weight:800;font-size:1.15rem;color:#003087;letter-spacing:-0.02em;direction:ltr;">Pay<span style="color:#0070BA;">Pal</span></span>
            <span class="badge badge-paypal">وضع المحاكاة</span>
          </div>
          <button type="button" class="icon-btn" id="pp-close-btn" aria-label="إغلاق">${icon('close')}</button>
        </div>
        <div class="modal-body" style="display:grid;gap:1.1rem;">
          <div style="background:#F4F9FD;border:1px solid #C8DFEF;border-radius:10px;padding:0.85rem 1rem;font-size:0.84rem;color:#16496C;line-height:1.6;">
            هذه نافذة محاكاة لبوابة <strong>PayPal Checkout API v2</strong> أثناء التطوير. فور إضافة
            <code dir="ltr">PAYPAL_CLIENT_ID</code> و <code dir="ltr">PAYPAL_CLIENT_SECRET</code> في ملف <code dir="ltr">.env</code>، سيعمل الربط الحقيقي تلقائيًا.
          </div>

          <div style="display:grid;gap:0.45rem;border:1px solid var(--border-light);border-radius:10px;padding:1rem;">
            <div class="summary-row">
              <span>التاجر</span>
              <strong>متجر مَدَار (MADAR)</strong>
            </div>
            <div class="summary-row">
              <span>رقم طلب المتجر</span>
              <span class="num" style="font-weight:600;">${escapeHtml(order.orderNumber)}</span>
            </div>
            <div class="summary-row">
              <span>معرّف PayPal</span>
              <span class="num" style="font-size:0.82rem;color:var(--ink-muted);">${escapeHtml(created.paypalOrderId)}</span>
            </div>
            <div class="summary-row total">
              <span>المبلغ المستحق</span>
              <span class="price" style="color:#003087;">${formatMoney(order.pricing.total, order.pricing.currency)}</span>
            </div>
          </div>

          <div class="field">
            <label for="pp-payer-email">البريد الإلكتروني لحساب PayPal التجريبي</label>
            <input id="pp-payer-email" class="input" type="email" dir="ltr" value="${escapeHtml(order.customer.email)}" />
          </div>

          <div id="pp-error" class="field-error" style="display:none;"></div>

          <div style="display:grid;gap:0.6rem;">
            <button type="button" class="btn btn-paypal btn-lg btn-block" id="pp-confirm-btn">
              ${icon('lock', 'icon-sm')}
              تأكيد الدفع عبر PayPal
            </button>
            <button type="button" class="btn btn-secondary btn-block" id="pp-cancel-btn">
              إلغاء والعودة لإتمام الطلب
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');

    const close = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
    };

    const handleCancel = () => {
      close();
      resolve(null);
    };

    modal.querySelector('#pp-close-btn').addEventListener('click', handleCancel);
    modal.querySelector('#pp-cancel-btn').addEventListener('click', handleCancel);

    modal.querySelector('#pp-confirm-btn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const errBox = modal.querySelector('#pp-error');
      const payerEmail = modal.querySelector('#pp-payer-email').value.trim();

      errBox.style.display = 'none';
      btn.disabled = true;
      btn.textContent = 'جارٍ تأكيد الدفعة...';

      try {
        const result = await api.capturePayPalOrder({
          orderNumber: order.orderNumber,
          paypalOrderId: created.paypalOrderId,
          payerEmail,
        });
        close();
        resolve(result);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
        btn.disabled = false;
        btn.innerHTML = `${icon('lock', 'icon-sm')} تأكيد الدفع عبر PayPal`;
      }
    });
  });
}
