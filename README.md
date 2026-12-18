# وطن الحياة — المتجر ومنصة الفريق

نظام واجهة عربي (RTL) لشركة وطن الحياة في طرابلس، ليبيا: متجر للزبائن، طلبات الصيدليات، جولة رف للمرشندايزر، ولوحة مدير.
الواجهة HTML/CSS/JS عادي (ES modules) بلا إطار ثقيل، والخادم Google Apps Script + Google Sheets + Drive.

## الحالة

- **المرحلة 0** — تدقيق وأرشفة المسودة السابقة في `legacy/` ✅
- **المرحلة 1** — الأساس: الهوية، الكتالوج الموحّد، API، المصادقة، خادم Apps Script، صفحة الدخول ✅
- **المرحلة 2** — المتجر العام (`index.html`): الهيرو، من نحن، المنتجات، السلة، إتمام الطلب، شاشة التأكيد ✅
- المرحلة 3 — طلبات الصيدليات

## البنية

```
config.js               إعدادات عامة (لا أسرار)
data/catalog.json       نسخة المنتجات الاحتياطية (المصدر الرسمي: ورقة products)
assets/css/             tokens · base · components
assets/js/              api · auth · catalog · cart · offline · ui
assets/js/pages/        سكربتات الصفحات
apps-script.gs          خادم Apps Script (Sheets + Drive)
login.html              دخول موحّد لكل الأدوار
tests/                  Node unit + Playwright e2e
legacy/                 المسودة القديمة كمرجع فقط
docs/                   التدقيق ودليل الاستخدام
```

## التشغيل محلياً

```bash
npm install
npm run serve          # http://127.0.0.1:4173
```

افتح `http://127.0.0.1:4173/login.html`. الكاميرا وPWA تحتاج HTTPS، أما الصفحات العادية فتعمل محلياً.

### حسابات التجربة المحلية

شغّل `npm run dev` (خادم ملفات + API وهمي بنفس عقد Apps Script) ثم افتح `http://127.0.0.1:4173/`:

| الدور | اسم المستخدم | كلمة السر |
|---|---|---|
| مدير | `manager` | `manager1234` |
| صيدلية | `pharmacy` | `pharmacy1234` |
| مندوب مبيعات | `sales` | `sales1234` |
| مرشندايزر | `merch` | `merch1234` |

هذه الحسابات موجودة في `tools/dev-server.js` للتطوير المحلي فقط، ولا تُنشر مع الموقع.

## إعداد الخادم (Google Apps Script)

1. أنشئ Google Sheet جديداً باسم مناسب، ثم من القائمة: Extensions ← Apps Script.
2. الصق محتوى `apps-script.gs` في `Code.gs` واحفظ.
3. نفّذ `setup()` مرة واحدة (ينشئ الأوراق والمجلد الخاص والأسرار).
4. نفّذ `createManager('admin', 'كلمة سر قوية هنا', 'اسم المدير')`.
5. ارفع `data/catalog.json` إلى Google Drive ثم نفّذ `importCatalogFromDrive('catalog.json')` مرة واحدة.
6. Deploy ← New deployment ← Web app:
   - Execute as: **Me**
   - Who has access: **Anyone**
7. انسخ رابط `/exec` وضعه في `config.js` في الحقل `apiUrl`.

لإضافة صيدلية أو مستخدم استخدم المدير لاحقاً، أو نفّذ `savePharmacy_` / `createManager` من محرر Apps Script عند الحاجة.

### النسخ الاحتياطي اليومي

نفّذ `installTriggers()` مرة واحدة. ينسخ الجدول يومياً إلى مجلد `Watan Alhaya Backups` ويحتفظ بآخر 30 نسخة.

## الأدوار

| الدور | الصفحة |
|---|---|
| `manager` | `manager.html` |
| `merch` | `stock-visit.html` |
| `sales` | `pharmacy-order.html` |
| `pharmacy` | `pharmacy-order.html` |

الحساب يُنشأ من المدير فقط. الحماية الحقيقية على الخادم: كل طلب يتحقق من التوكن والدور، لا من الواجهة.

## الاختبارات

```bash
npm test              # check + unit + Playwright
npm run test:unit     # Node test
npm run test:e2e      # Playwright (يستخدم Chrome المثبت)
```

## النشر

- الواجهة: GitHub Pages أو Cloudflare Pages / Netlify (ملفات ثابتة + HTTPS).
- الخادم: Apps Script Web App مستقل.
- لا ترفع أسراراً: كلمات السر والتوكن داخل Apps Script Properties فقط.

## الأمان

- كلمات السر مشفّرة بملح سري، والتوكن موقّع بصلاحية محدودة.
- قفل 15 دقيقة بعد 5 محاولات فاشلة.
- التحقق من الدور في كل عملية، وتهريب النصوص في الواجهة.
- الصور في Drive خاص ولا تُقرأ إلا عبر الخادم للمدير.
