/*
 * إعدادات وطن الحياة العامة.
 * لا تضع هنا أي أسرار أو كلمات سر — كل ما في هذا الملف يظهر للمستخدم.
 */
window.WL_CONFIG = {
  // عنوان تطبيق Apps Script المنشور. اتركه فارغاً قبل النشر.
  apiUrl: 'https://script.google.com/macros/s/AKfycbxH7J5DfHnpeyL5f3kwDy6ixwSwo4NB_O4ihPIvcuE-wSOx2OSCtK4zC_r0Sr1eYRIf/exec',

  // للاختبار المحلي فقط: خادم التطوير tools/dev-server.js على نفس منفذ الصفحة.
  devApiUrl: 'http://127.0.0.1:4173/api',

  company: {
    name: 'وطن الحياة',
    nameEn: 'Watan Alhaya Co',
    city: 'طرابلس، ليبيا',
    phone: '218935471850',        // رقم تجريبي معتمد من العميل حتى اعتماد الرقم الرسمي
    phoneDisplay: '093 547 1850',
    email: 'pbserumlibya@gmail.com',
    site: 'https://watanalahaya.co',
    hours: ''                     // تُملأ من العميل، وتُخفى في الواجهة إن كانت فارغة
  },

  currency: 'د.ل',
  locale: 'ar-LY',
  orderPrefix: 'ORD',

  session: {
    key: 'wl-session-v1',
    cartKey: 'wl-cart-v1',
    catalogKey: 'wl-catalog-v1',
    outbox: 'wl-outbox'
  },

  pages: {
    store: 'index.html',
    login: 'login.html',
    // صفحات الأدوار الكاملة تُضاف في المراحل التالية؛ هذه وجهة مؤقتة آمنة.
    manager: 'account.html',
    merch: 'account.html',
    sales: 'account.html',
    pharmacy: 'account.html'
  },

  roles: ['manager', 'merch', 'sales', 'pharmacy'],

  limits: {
    photoMax: 1100,
    photoQuality: 0.68,
    orderItems: 40,
    quantityMax: 999
  }
};
