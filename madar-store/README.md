# متجر مَدَار (MADAR) الإلكتروني

متجر إلكتروني عربي حديث ومتجاوب لبيع المنتجات المادية، مبني ببنية نظيفة وقابلة للتوسّع مع نظام حفظ وتسجيل للطلبات وجاهزية كاملة للربط مع **PayPal Checkout API v2**.

## التشغيل السريع

```bash
npm install
cp .env.example .env
npm start
```

افتح المتصفح على `http://localhost:3000`.

## المزايا المنفّذة

- واجهة رئيسية عصرية متجاوبة (`RTL`) على الهاتف والكمبيوتر.
- كتالوج منتجات متكامل (`/shop`) مع البحث، التصفية بالفئة، التوفر، السعر، والترتيب.
- صفحة مستقلة لكل منتج (`/product/:slug`) مع معرض صور، خيارات ألوان/إصدارات، مؤشر مخزون، مواصفات، تقييمات حقيقية محفوظة على الخادم، ومنتجات مقترحة.
- سلة مشتريات تفاعلية منزلقة (Drawer) + صفحة سلة كاملة (`/cart`) مع شريط الشحن المجاني وكوبونات الخصم (`MADAR10`, `WELCOME15`, `SAVE20`).
- صفحة إتمام الطلب (`/checkout`) مع التحقق من صحة البيانات، احتساب الأسعار والخصومات على الخادم (Server-authoritative pricing)، واختيار طريقة الشحن والدفع.
- نظام تسجيل وحفظ وتتبع الطلبات (`/orders` و`/orders/:orderNumber`) مع طباعة الفاتورة وتحديث حالة الطلب.
- بنية جاهزة بالكامل لربط **PayPal Checkout API v2** مع وضع محاكاة تفاعلي (`sandbox_mock`) يعمل فورًا أثناء التطوير.

## خطوات الربط الفعلي مع PayPal Checkout API

1. أنشئ تطبيقًا في [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/).
2. انسخ `Client ID` و`Client Secret` (من Sandbox للتجربة أو Live للإنتاج).
3. أضف القيم داخل ملف `.env`:

```env
PAYPAL_MODE=sandbox
PAYPAL_CLIENT_ID=your_real_paypal_client_id
PAYPAL_CLIENT_SECRET=your_real_paypal_client_secret
PAYPAL_CURRENCY=USD
```

4. أعد تشغيل الخادم (`npm start`).
   - يتحوّل [`src/services/paypalService.js`](src/services/paypalService.js) تلقائيًا من `sandbox_mock` إلى استدعاءات PayPal REST API الحقيقية (`POST /v1/oauth2/token`, `POST /v2/checkout/orders`, `POST /v2/checkout/orders/:id/capture`).
   - لا يتم كشف `PAYPAL_CLIENT_SECRET` للواجهة الأمامية إطلاقًا.
