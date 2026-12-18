/**
 * وطن الحياة — خادم Apps Script
 * البيانات: Google Sheets · الصور: مجلد Drive خاص
 *
 * النشر:
 *   1) نفّذ setup() مرة واحدة من محرر Apps Script.
 *   2) نفّذ createManager('admin','كلمة سر قوية','اسم المدير').
 *   3) Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 *   4) ضع رابط /exec في config.js (apiUrl).
 *
 * كل الطلبات POST بجسم JSON ونوع text/plain.
 */

var CFG = {
  SHEETS: {
    users: ['username', 'name', 'role', 'hash', 'active', 'pharmacyId'],
    pharmacies: ['id', 'name', 'area', 'address', 'phone', 'owner', 'active'],
    products: ['sku', 'name_en', 'name_ar', 'brand', 'category', 'size', 'flavor', 'dose', 'usage', 'benefits', 'price_retail', 'price_wholesale', 'in_stock', 'image', 'active', 'sort'],
    orders: ['id', 'time', 'channel', 'name', 'phone', 'area', 'address', 'payment', 'items_json', 'total', 'status', 'note', 'by', 'pharmacyId'],
    visits: ['id', 'time', 'merchUser', 'pharmacyId', 'before_photo', 'after_photo', 'items_json', 'notes', 'status', 'manager_note'],
    day_reports: ['id', 'date', 'merchUser', 'visits_count', 'shortage', 'expiring', 'summary', 'sent_at'],
    audit: ['time', 'user', 'action', 'ref']
  },
  ROLES: ['manager', 'merch', 'sales', 'pharmacy'],
  ORDER_STATUS: ['جديد', 'مؤكد', 'قيد التوصيل', 'تم التسليم', 'ملغي'],
  VISIT_STATUS: ['بانتظار المراجعة', 'معتمد', 'يتطلب متابعة'],
  PAYMENTS: ['نقداً عند الاستلام', 'تحويل مصرفي', 'بطاقة عند الاستلام'],
  LOCK_MINUTES: 15,
  MAX_ATTEMPTS: 5,
  MAX_PHOTO_CHARS: 1600000,
  TOKEN_DAYS: { manager: 1, merch: 7, sales: 7, pharmacy: 7 }
};

/* ================= entry points ================= */

function doPost(e) {
  var req = {};
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return out_({ ok: false, error: 'validation:صيغة الطلب غير صحيحة' });
  }
  try {
    var result = route_(req);
    return out_(Object.assign({ ok: true }, result));
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    var message = String((err && err.message) || err);
    if (message.indexOf('AUTH:') === 0) return out_({ ok: false, error: 'auth' });
    if (message.indexOf('FORBIDDEN:') === 0) return out_({ ok: false, error: 'forbidden' });
    if (message.indexOf('LOCKED:') === 0) return out_({ ok: false, error: 'locked' });
    if (message.indexOf('VALIDATION:') === 0) return out_({ ok: false, error: 'validation:' + message.slice(11) });
    return out_({ ok: false, error: 'server' });
  }
}

function doGet() {
  return out_({ ok: true, service: 'watan-alhaya', version: 1 });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function route_(req) {
  var action = String(req.action || '');
  var user = req.token ? verifyToken_(req.token) : null;

  switch (action) {
    case 'login': return login_(req);
    case 'me': return { user: publicUser_(requireUser_(user)) };
    case 'products': return { products: listProducts_(user) };
    case 'placeOrder': return placeOrder_(req, null);
    case 'placePharmacyOrder': return placeOrder_(req, requireRole_(user, ['pharmacy', 'sales']));
    case 'myOrders': return { orders: myOrders_(requireRole_(user, ['pharmacy', 'sales']), req) };
    case 'pharmacies': return { pharmacies: listPharmacies_(requireRole_(user, ['merch', 'sales', 'manager'])) };
    case 'saveVisit': return saveVisit_(req, requireRole_(user, ['merch']));
    case 'saveDayReport': return saveDayReport_(req, requireRole_(user, ['merch']));
    case 'reports': return { reports: listReports_(requireRole_(user, ['manager']), req) };
    case 'photo': return { data: readPhoto_(req, requireRole_(user, ['manager'])) };
    case 'setVisitStatus': return setVisitStatus_(req, requireRole_(user, ['manager']));
    case 'orders': return { orders: listOrders_(requireRole_(user, ['manager']), req) };
    case 'setOrderStatus': return setOrderStatus_(req, requireRole_(user, ['manager']));
    case 'users': return { users: listUsers_(requireRole_(user, ['manager'])) };
    case 'saveUser': return saveUser_(req, requireRole_(user, ['manager']));
    case 'savePharmacy': return savePharmacy_(req, requireRole_(user, ['manager']));
    case 'saveProduct': return saveProduct_(req, requireRole_(user, ['manager']));
    case 'stats': return stats_(requireRole_(user, ['manager']));
    default: throw new Error('VALIDATION:عملية غير معروفة');
  }
}

/* ================= auth ================= */

function login_(req) {
  var username = String(req.username || '').trim().toLowerCase();
  var password = String(req.password || '');
  if (!username || !password) throw new Error('AUTH:');

  var user = rows_('users').find(function (u) { return String(u.username).toLowerCase() === username; });
  if (!user || !truthy_(user.active)) throw new Error('AUTH:');

  var lock = lockState_(username);
  if (lock.until && Date.now() < lock.until) throw new Error('LOCKED:');

  if (!verifyPassword_(password, String(user.hash || ''))) {
    registerFailure_(username, lock);
    throw new Error('AUTH:');
  }

  clearLock_(username);
  var exp = tokenExpiry_(user.role);
  var token = makeToken_(user, exp);
  audit_(username, 'login', '');
  return { token: token, user: publicUser_(user), exp: exp };
}

function requireUser_(user) {
  if (!user) throw new Error('AUTH:');
  return user;
}

function requireRole_(user, roles) {
  requireUser_(user);
  if (roles.indexOf(user.role) < 0) throw new Error('FORBIDDEN:');
  return user;
}

function publicUser_(user) {
  return { username: user.username, name: user.name, role: user.role, pharmacyId: user.pharmacyId || '' };
}

function lockState_(username) {
  var raw = props_().getProperty('lock:' + username);
  if (!raw) return { count: 0, until: 0 };
  try { return JSON.parse(raw); } catch (err) { return { count: 0, until: 0 }; }
}

function registerFailure_(username, lock) {
  var count = (lock.count || 0) + 1;
  var state = { count: count, until: 0 };
  if (count >= CFG.MAX_ATTEMPTS) {
    state = { count: 0, until: Date.now() + CFG.LOCK_MINUTES * 60000 };
  }
  props_().setProperty('lock:' + username, JSON.stringify(state));
}

function clearLock_(username) {
  props_().deleteProperty('lock:' + username);
}

function hashPassword_(password, salt) {
  var value = salt + ':' + password;
  for (var i = 0; i < 2000; i++) {
    value = Utilities.base64Encode(Utilities.computeHmacSha256Signature(value, salt + ':' + i));
  }
  return salt + '$' + value;
}

function verifyPassword_(password, stored) {
  var parts = String(stored).split('$');
  if (parts.length !== 2) return false;
  var candidate = hashPassword_(password, parts[0]);
  if (candidate.length !== stored.length) return false;
  var diff = 0;
  for (var i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ stored.charCodeAt(i);
  }
  return diff === 0;
}

function tokenExpiry_(role) {
  var days = CFG.TOKEN_DAYS[role] || 7;
  return Date.now() + days * 24 * 60 * 60 * 1000;
}

function makeToken_(user, exp) {
  var payload = b64urlText_(JSON.stringify({ u: user.username, r: user.role, e: exp || tokenExpiry_(user.role) }));
  var sig = hex_(Utilities.computeHmacSha256Signature(payload, secret_()));
  return payload + '.' + sig;
}

function verifyToken_(token) {
  var parts = String(token).split('.');
  if (parts.length !== 2) throw new Error('AUTH:');
  var expected = hex_(Utilities.computeHmacSha256Signature(parts[0], secret_()));
  if (!safeEqual_(parts[1], expected)) throw new Error('AUTH:');
  var payload;
  try {
    payload = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
  } catch (err) {
    throw new Error('AUTH:');
  }
  if (!payload.e || Date.now() > Number(payload.e)) throw new Error('AUTH:');
  var user = rows_('users').find(function (u) { return String(u.username).toLowerCase() === String(payload.u).toLowerCase(); });
  if (!user || !truthy_(user.active)) throw new Error('AUTH:');
  return user;
}

function safeEqual_(a, b) {
  if (String(a).length !== String(b).length) return false;
  var diff = 0;
  for (var i = 0; i < String(a).length; i++) diff |= String(a).charCodeAt(i) ^ String(b).charCodeAt(i);
  return diff === 0;
}

function secret_() {
  var value = props_().getProperty('TOKEN_SECRET');
  if (!value) throw new Error('server');
  return value;
}

function salt_() {
  var value = props_().getProperty('PASSWORD_SALT');
  if (!value) throw new Error('server');
  return value;
}

/* ================= products ================= */

function listProducts_(user) {
  var canSeeWholesale = Boolean(user && ['pharmacy', 'sales', 'manager'].indexOf(user.role) >= 0);
  return rows_('products')
    .filter(function (p) { return truthy_(p.active); })
    .sort(function (a, b) { return Number(a.sort || 0) - Number(b.sort || 0); })
    .map(function (p) {
      return {
        sku: p.sku,
        name_en: p.name_en,
        name_ar: p.name_ar,
        brand: p.brand,
        category: p.category,
        size: p.size,
        flavor: p.flavor,
        dose: p.dose,
        usage: p.usage,
        benefits: parseList_(p.benefits),
        price_retail: Number(p.price_retail || 0),
        price_wholesale: canSeeWholesale ? Number(p.price_wholesale || 0) : 0,
        in_stock: truthy_(p.in_stock),
        image: p.image,
        active: truthy_(p.active),
        sort: Number(p.sort || 0)
      };
    });
}

/* ================= orders ================= */

function placeOrder_(req, user) {
  var channel = user ? (user.role === 'pharmacy' ? 'pharmacy' : 'sales') : 'web';
  var name = clean_(req.name, 0, 80, false);
  var phone = normalizePhone_(req.phone);
  var area = clean_(req.area, 0, 80, false);
  var address = clean_(req.address, 0, 240, false);
  var payment = String(req.payment || '');
  if (CFG.PAYMENTS.indexOf(payment) < 0) throw new Error('VALIDATION:طريقة الدفع غير صحيحة');
  var note = clean_(req.note, 0, 300, false);

  var pharmacy = null;
  var pharmacyId = '';
  if (user) {
    if (user.role === 'pharmacy') {
      pharmacyId = String(user.pharmacyId || '');
      pharmacy = pharmacyById_(pharmacyId);
      if (!pharmacy) throw new Error('VALIDATION:حساب الصيدلية غير مرتبط بصيدلية');
      name = pharmacy.name;
    } else {
      pharmacyId = String(req.pharmacyId || '');
      pharmacy = pharmacyById_(pharmacyId);
      if (!pharmacy) throw new Error('VALIDATION:اختر صيدلية صحيحة');
      name = pharmacy.name;
    }
    area = area || pharmacy.area || '';
    address = address || pharmacy.address || '';
  }

  if (!name) throw new Error('VALIDATION:الاسم مطلوب');
  if (!phone) throw new Error('VALIDATION:رقم الهاتف غير صحيح');
  if (!area) throw new Error('VALIDATION:المدينة أو المنطقة مطلوبة');
  if (!address) throw new Error('VALIDATION:عنوان التوصيل مطلوب');

  var cart = sanitizeItems_(req.items, user && user.role === 'pharmacy');
  var id = orderId_(req.id);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var existing = findById_('orders', id);
    if (existing) return { id: existing.id, total: Number(existing.total || 0), status: existing.status, duplicate: true };
    var total = cart.reduce(function (n, x) { return n + x.price * x.qty; }, 0);
    append_('orders', {
      id: id,
      time: new Date().toISOString(),
      channel: channel,
      name: name,
      phone: phone,
      area: area,
      address: address,
      payment: payment,
      items_json: JSON.stringify(cart),
      total: total,
      status: 'جديد',
      note: note,
      by: user ? user.username : '',
      pharmacyId: pharmacyId
    });
    audit_(user ? user.username : 'guest', 'placeOrder', id);
    return { id: id, total: total, status: 'جديد' };
  } finally {
    lock.releaseLock();
  }
}

function sanitizeItems_(items, wholesale) {
  if (!Array.isArray(items) || !items.length) throw new Error('VALIDATION:أضف منتجاً واحداً على الأقل');
  if (items.length > 40) throw new Error('VALIDATION:عدد المنتجات كبير');
  var products = rows_('products');
  var out = [];
  items.forEach(function (item) {
    var p = products.find(function (x) { return String(x.sku) === String(item && item.sku); });
    if (!p || !truthy_(p.active)) throw new Error('VALIDATION:منتج غير متاح');
    var qty = Math.floor(Number(item.qty || 0));
    if (!qty || qty < 1 || qty > 999) throw new Error('VALIDATION:كمية غير صحيحة');
    var price = wholesale && Number(p.price_wholesale) > 0 ? Number(p.price_wholesale) : Number(p.price_retail || 0);
    out.push({ sku: p.sku, name: p.name_ar, qty: qty, price: price });
  });
  return out;
}

function orderId_(value) {
  var id = String(value || '').toUpperCase();
  if (/^ORD-\d{6}-[A-Z0-9]{4}$/.test(id)) return id;
  var d = new Date();
  var ymd = String(d.getFullYear()).slice(2) + pad_(d.getMonth() + 1) + pad_(d.getDate());
  var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var tail = '';
  for (var i = 0; i < 4; i++) tail += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  return 'ORD-' + ymd + '-' + tail;
}

function myOrders_(user, req) {
  var list = rows_('orders');
  if (user.role === 'pharmacy') {
    var pid = String(user.pharmacyId || '');
    list = list.filter(function (o) { return String(o.pharmacyId) === pid; });
  } else {
    list = list.filter(function (o) { return String(o.by) === String(user.username); });
  }
  return list.sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); })
    .slice(0, 100)
    .map(orderOut_);
}

function orderOut_(o) {
  var items = [];
  try { items = JSON.parse(o.items_json || '[]'); } catch (err) { items = []; }
  return {
    id: o.id, time: o.time, channel: o.channel, name: o.name,
    phone: o.phone, area: o.area, address: o.address, payment: o.payment,
    items: items, total: Number(o.total || 0), status: o.status,
    note: o.note, by: o.by, pharmacyId: o.pharmacyId
  };
}

function listOrders_(user, req) {
  var status = String(req.status || '');
  return rows_('orders')
    .filter(function (o) { return !status || o.status === status; })
    .sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); })
    .slice(0, 300)
    .map(orderOut_);
}

function setOrderStatus_(req, user) {
  var id = String(req.id || '');
  var status = String(req.status || '');
  if (CFG.ORDER_STATUS.indexOf(status) < 0) throw new Error('VALIDATION:حالة غير صحيحة');
  var row = findById_('orders', id);
  if (!row) throw new Error('VALIDATION:الطلب غير موجود');
  updateById_('orders', id, { status: status });
  audit_(user.username, 'setOrderStatus', id + ':' + status);
  return { id: id, status: status };
}

/* ================= pharmacies ================= */

function pharmacyById_(id) {
  return rows_('pharmacies').find(function (p) { return String(p.id) === String(id) && truthy_(p.active); }) || null;
}

function listPharmacies_(user) {
  return rows_('pharmacies')
    .filter(function (p) { return truthy_(p.active); })
    .map(function (p) { return { id: p.id, name: p.name, area: p.area, address: p.address, phone: p.phone, owner: p.owner }; });
}

/* ================= visits ================= */

function saveVisit_(req, user) {
  var id = String(req.id || '');
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) throw new Error('VALIDATION:معرّف الزيارة غير صحيح');
  var pharmacy = pharmacyById_(req.pharmacyId);
  if (!pharmacy) throw new Error('VALIDATION:الصيدلية غير موجودة');
  var items = req.items;
  if (!Array.isArray(items) || !items.length) throw new Error('VALIDATION:أضف صنفاً واحداً على الأقل');
  if (items.length > 200) throw new Error('VALIDATION:عدد الأصناف كبير');
  var json = JSON.stringify(items);
  if (json.length > 200000) throw new Error('VALIDATION:بيانات الأصناف كبيرة');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (findById_('visits', id)) return { id: id, duplicate: true };
    var before = savePhoto_(req.before, 'before-' + id);
    var after = savePhoto_(req.after, 'after-' + id);
    append_('visits', {
      id: id,
      time: new Date().toISOString(),
      merchUser: user.username,
      pharmacyId: pharmacy.id,
      before_photo: before,
      after_photo: after,
      items_json: json,
      notes: clean_(req.notes, 0, 500, false),
      status: 'بانتظار المراجعة',
      manager_note: ''
    });
    audit_(user.username, 'saveVisit', id);
    return { id: id, status: 'بانتظار المراجعة' };
  } finally {
    lock.releaseLock();
  }
}

function listReports_(user, req) {
  var onlyToday = String(req.scope || '') === 'today';
  var today = new Date().toDateString();
  var pharmacies = rows_('pharmacies');
  return rows_('visits')
    .filter(function (v) { return !onlyToday || new Date(v.time).toDateString() === today; })
    .sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); })
    .slice(0, 200)
    .map(function (v) {
      var items = [];
      try { items = JSON.parse(v.items_json || '[]'); } catch (err) { items = []; }
      var ph = pharmacies.find(function (p) { return String(p.id) === String(v.pharmacyId); });
      return {
        id: v.id, time: v.time, merchUser: v.merchUser,
        pharmacyId: v.pharmacyId, pharmacy: ph ? ph.name : v.pharmacyId,
        area: ph ? ph.area : '',
        before_photo: v.before_photo, after_photo: v.after_photo,
        items: items, notes: v.notes, status: v.status, manager_note: v.manager_note
      };
    });
}

function setVisitStatus_(req, user) {
  var id = String(req.id || '');
  var status = String(req.status || '');
  if (CFG.VISIT_STATUS.indexOf(status) < 0) throw new Error('VALIDATION:حالة غير صحيحة');
  var row = findById_('visits', id);
  if (!row) throw new Error('VALIDATION:الزيارة غير موجودة');
  updateById_('visits', id, { status: status, manager_note: clean_(req.note, 0, 500, false) });
  audit_(user.username, 'setVisitStatus', id + ':' + status);
  return { id: id, status: status };
}

function readPhoto_(req, user) {
  var id = String(req.id || '');
  var visits = rows_('visits');
  var allowed = false;
  visits.forEach(function (v) {
    var ids = [v.before_photo, v.after_photo];
    try {
      JSON.parse(v.items_json || '[]').forEach(function (x) { if (x.evidence) ids.push(x.evidence); });
    } catch (err) { /* ignore */ }
    if (ids.indexOf(id) >= 0) allowed = true;
  });
  if (!allowed) throw new Error('FORBIDDEN:');
  var file = DriveApp.getFileById(id);
  var blob = file.getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

function savePhoto_(dataUrl, prefix) {
  if (!dataUrl) return '';
  var value = String(dataUrl);
  if (value.length > CFG.MAX_PHOTO_CHARS) throw new Error('VALIDATION:الصورة كبيرة جداً');
  var match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) throw new Error('VALIDATION:صيغة الصورة غير صحيحة');
  var blob = Utilities.newBlob(Utilities.base64Decode(match[2]), match[1], prefix + '-' + Date.now() + '.jpg');
  var file = driveFolder_().createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return file.getId();
}

/* ================= day reports ================= */

function saveDayReport_(req, user) {
  var id = String(req.id || '');
  if (!id) throw new Error('VALIDATION:معرّف التقرير مطلوب');
  var date = String(req.date || today_());
  var visits = rows_('visits').filter(function (v) {
    return String(v.merchUser) === String(user.username) && dayOf_(v.time) === date;
  });
  var shortage = 0;
  var expiring = 0;
  visits.forEach(function (v) {
    var items = [];
    try { items = JSON.parse(v.items_json || '[]'); } catch (err) { items = []; }
    items.forEach(function (x) {
      var before = Number(x.before || 0);
      var after = Number(x.after || 0);
      if (after < before) shortage += before - after;
      if (x.expiry && monthsAhead_(x.expiry, 6)) expiring += 1;
    });
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (findById_('day_reports', id)) return { id: id, duplicate: true };
    append_('day_reports', {
      id: id, date: date, merchUser: user.username,
      visits_count: visits.length, shortage: shortage, expiring: expiring,
      summary: clean_(req.summary, 0, 1000, false),
      sent_at: new Date().toISOString()
    });
    audit_(user.username, 'saveDayReport', id);
    return { id: id, visits: visits.length, shortage: shortage, expiring: expiring };
  } finally {
    lock.releaseLock();
  }
}

/* ================= users (manager) ================= */

function listUsers_(user) {
  return rows_('users').map(function (u) {
    return { username: u.username, name: u.name, role: u.role, active: truthy_(u.active), pharmacyId: u.pharmacyId || '' };
  });
}

function saveUser_(req, user) {
  var username = String(req.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('VALIDATION:اسم المستخدم غير صحيح');
  var role = String(req.role || '');
  if (CFG.ROLES.indexOf(role) < 0) throw new Error('VALIDATION:الدور غير صحيح');
  var name = clean_(req.name, 2, 80, true);
  var active = req.active === undefined ? true : Boolean(req.active);
  var pharmacyId = role === 'pharmacy' ? String(req.pharmacyId || '') : '';
  if (role === 'pharmacy' && !pharmacyById_(pharmacyId)) throw new Error('VALIDATION:اختر صيدلية صحيحة');

  var row = rows_('users').find(function (u) { return String(u.username).toLowerCase() === username; });
  if (row && String(row.username) === String(user.username) && !active) throw new Error('VALIDATION:لا يمكنك تعطيل حسابك');
  if (row && row.role === 'manager' && role !== 'manager') {
    var managers = rows_('users').filter(function (u) { return u.role === 'manager' && truthy_(u.active); });
    if (managers.length <= 1) throw new Error('VALIDATION:يجب بقاء مدير واحد على الأقل');
  }

  var password = String(req.password || '');
  if (!row && password.length < 8) throw new Error('VALIDATION:كلمة السر 8 أحرف على الأقل');
  if (password && password.length < 8) throw new Error('VALIDATION:كلمة السر 8 أحرف على الأقل');

  var values = { name: name, role: role, active: active, pharmacyId: pharmacyId };
  if (password) values.hash = hashPassword_(password, salt_());

  if (row) {
    updateById_('users', row.username, values);
  } else {
    values.username = username;
    values.hash = values.hash || hashPassword_('change-me-' + Date.now(), salt_());
    append_('users', values);
  }
  audit_(user.username, 'saveUser', username + ':' + role);
  return { username: username, role: role, active: active };
}

/* ================= pharmacies/products (manager) ================= */

function savePharmacy_(req, user) {
  var id = String(req.id || slug_(req.name));
  if (!id) throw new Error('VALIDATION:اسم الصيدلية مطلوب');
  var values = {
    name: clean_(req.name, 2, 80, true),
    area: clean_(req.area, 0, 80, false),
    address: clean_(req.address, 0, 200, false),
    phone: clean_(req.phone, 0, 30, false),
    owner: clean_(req.owner, 0, 80, false),
    active: req.active === undefined ? true : Boolean(req.active)
  };
  var row = findById_('pharmacies', id);
  if (row) updateById_('pharmacies', id, values);
  else append_('pharmacies', Object.assign({ id: id }, values));
  audit_(user.username, 'savePharmacy', id);
  return { id: id };
}

function saveProduct_(req, user) {
  var sku = String(req.sku || '').trim();
  if (!/^[a-z0-9-]{2,40}$/i.test(sku)) throw new Error('VALIDATION:رمز المنتج غير صحيح');
  var values = {
    name_en: clean_(req.name_en, 1, 120, true),
    name_ar: clean_(req.name_ar, 1, 120, true),
    brand: clean_(req.brand, 1, 60, true),
    category: clean_(req.category, 1, 60, true),
    size: clean_(req.size, 0, 40, false),
    flavor: clean_(req.flavor, 0, 40, false),
    dose: clean_(req.dose, 0, 60, false),
    usage: clean_(req.usage, 0, 300, false),
    benefits: JSON.stringify(Array.isArray(req.benefits) ? req.benefits.slice(0, 12).map(function (x) { return clean_(x, 1, 160, true); }) : []),
    price_retail: Math.max(0, Number(req.price_retail) || 0),
    price_wholesale: Math.max(0, Number(req.price_wholesale) || 0),
    in_stock: req.in_stock === undefined ? true : Boolean(req.in_stock),
    image: clean_(req.image, 0, 300, false),
    active: req.active === undefined ? true : Boolean(req.active),
    sort: Number(req.sort) || 0
  };
  var row = findById_('products', sku);
  if (row) updateById_('products', sku, values);
  else append_('products', Object.assign({ sku: sku }, values));
  audit_(user.username, 'saveProduct', sku);
  return { sku: sku };
}

/* ================= stats ================= */

function stats_(user) {
  var today = new Date().toDateString();
  var orders = rows_('orders').filter(function (o) { return new Date(o.time).toDateString() === today; });
  var visits = rows_('visits').filter(function (v) { return new Date(v.time).toDateString() === today; });
  return {
    orders: orders.length,
    revenue: orders.reduce(function (n, o) { return n + Number(o.total || 0); }, 0),
    pendingOrders: rows_('orders').filter(function (o) { return o.status === 'جديد'; }).length,
    visits: visits.length,
    pendingVisits: rows_('visits').filter(function (v) { return v.status === 'بانتظار المراجعة'; }).length,
    users: rows_('users').length,
    pharmacies: rows_('pharmacies').length,
    products: rows_('products').length
  };
}

/* ================= sheets ================= */

function props_() {
  return PropertiesService.getScriptProperties();
}

function ss_() {
  var id = props_().getProperty('SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('SS_ID missing: run setup() first');
  return active;
}

function sheet_(name) {
  var ss = ss_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    var headers = CFG.SHEETS[name];
    if (headers) sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function rows_(name) {
  var sheet = sheet_(name);
  var values = sheet.getDataRange().getValues();
  if (!values || values.length < 2) return [];
  var headers = values[0].map(String);
  return values.slice(1)
    .filter(function (row) { return row.join('') !== ''; })
    .map(function (row) {
      var obj = {};
      headers.forEach(function (header, i) { obj[header] = row[i]; });
      return obj;
    });
}

function append_(name, obj) {
  var sheet = sheet_(name);
  var headers = CFG.SHEETS[name];
  sheet.appendRow(headers.map(function (h) { return obj[h] === undefined ? '' : obj[h]; }));
}

function findById_(name, id) {
  var key = CFG.SHEETS[name][0];
  return rows_(name).find(function (row) { return String(row[key]) === String(id); }) || null;
}

function updateById_(name, id, values) {
  var sheet = sheet_(name);
  var headers = CFG.SHEETS[name];
  var key = headers[0];
  var data = sheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (String(data[r][0]) === String(id)) {
      headers.forEach(function (header, c) {
        if (Object.prototype.hasOwnProperty.call(values, header)) {
          sheet.getRange(r + 1, c + 1).setValue(values[header]);
        }
      });
      return true;
    }
  }
  return false;
}

/* ================= setup ================= */

function setup() {
  var ss = null;
  var existingId = props_().getProperty('SS_ID');
  if (existingId) ss = SpreadsheetApp.openById(existingId);
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) ss = SpreadsheetApp.create('Watan Alhaya Data');
  props_().setProperty('SS_ID', ss.getId());
  Object.keys(CFG.SHEETS).forEach(function (name) { sheet_(name); });
  if (!props_().getProperty('TOKEN_SECRET')) props_().setProperty('TOKEN_SECRET', randomHex_(48));
  if (!props_().getProperty('PASSWORD_SALT')) props_().setProperty('PASSWORD_SALT', randomHex_(24));
  if (!props_().getProperty('DRIVE_FOLDER_ID')) {
    var folders = DriveApp.getFoldersByName('Watan Alhaya Photos');
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('Watan Alhaya Photos');
    folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    props_().setProperty('DRIVE_FOLDER_ID', folder.getId());
  }
  Logger.log('Setup complete. Next: createManager(username, password, name)');
}

function createManager(username, password, name) {
  var usernameClean = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(usernameClean)) throw new Error('username must be 3-32 chars [a-z0-9._-]');
  if (String(password || '').length < 8) throw new Error('password must be at least 8 chars');
  if (!props_().getProperty('PASSWORD_SALT')) setup();
  var row = rows_('users').find(function (u) { return String(u.username).toLowerCase() === usernameClean; });
  var values = { name: String(name || usernameClean), role: 'manager', hash: hashPassword_(password, salt_()), active: true, pharmacyId: '' };
  if (row) updateById_('users', row.username, values);
  else append_('users', Object.assign({ username: usernameClean }, values));
  Logger.log('Manager saved: ' + usernameClean);
  return true;
}

function importCatalogFromDrive(fileName) {
  var files = DriveApp.getFilesByName(fileName || 'catalog.json');
  if (!files.hasNext()) throw new Error('catalog.json not found in Drive');
  var list = JSON.parse(files.next().getBlob().getDataAsString());
  var count = 0;
  list.forEach(function (p, i) {
    var sku = String(p.sku || p.id || '').trim();
    if (!sku) return;
    var values = {
      name_en: p.name_en || p.name || sku,
      name_ar: p.name_ar || p.ar || sku,
      brand: p.brand || 'Purelife Nutrition',
      category: p.category || '',
      size: p.size || p.qty || '',
      flavor: p.flavor || '',
      dose: p.dose === '—' ? '' : (p.dose || ''),
      usage: p.usage || '',
      benefits: JSON.stringify(p.benefits || []),
      price_retail: Number(p.price_retail || p.price || 0),
      price_wholesale: Number(p.price_wholesale || 0),
      in_stock: p.in_stock === undefined ? true : Boolean(p.in_stock),
      image: p.image || '',
      active: p.active === undefined ? true : Boolean(p.active),
      sort: Number(p.sort || i + 1)
    };
    var row = findById_('products', sku);
    if (row) updateById_('products', sku, values);
    else append_('products', Object.assign({ sku: sku }, values));
    count += 1;
  });
  Logger.log('Imported products: ' + count);
  return count;
}

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyBackup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(3).create();
  Logger.log('Daily backup trigger installed');
}

function dailyBackup() {
  var ss = ss_();
  var name = 'Watan Alhaya Backup ' + Utilities.formatDate(new Date(), 'GMT+2', 'yyyy-MM-dd');
  var copy = DriveApp.getFileById(ss.getId()).makeCopy(name, backupFolder_());
  var old = backupFolder_().getFiles();
  var files = [];
  while (old.hasNext()) {
    var f = old.next();
    if (f.getName().indexOf('Watan Alhaya Backup ') === 0) files.push(f);
  }
  files.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
  files.slice(30).forEach(function (f) { f.setTrashed(true); });
  Logger.log('Backup created: ' + copy.getName());
}

function backupFolder_() {
  var id = props_().getProperty('BACKUP_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var it = DriveApp.getFoldersByName('Watan Alhaya Backups');
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder('Watan Alhaya Backups');
  props_().setProperty('BACKUP_FOLDER_ID', folder.getId());
  return folder;
}

function driveFolder_() {
  var id = props_().getProperty('DRIVE_FOLDER_ID');
  if (!id) throw new Error('server');
  return DriveApp.getFolderById(id);
}

/* ================= small helpers ================= */

function audit_(user, action, ref) {
  try {
    append_('audit', { time: new Date().toISOString(), user: user || '', action: action || '', ref: ref || '' });
  } catch (err) { /* لا نُفشل العملية بسبب سجل التدقيق */ }
}

function clean_(value, min, max, required) {
  var text = String(value === undefined || value === null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (required && !text) throw new Error('VALIDATION:حقل مطلوب');
  if (text.length < min || text.length > max) throw new Error('VALIDATION:طول النص غير صحيح');
  return text;
}

function normalizePhone_(value) {
  var d = String(value || '').replace(/[^0-9+]/g, '');
  if (d.charAt(0) === '+') d = d.slice(1);
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.charAt(0) === '0') d = '218' + d.slice(1);
  else if (d.charAt(0) === '9' && d.length === 9) d = '218' + d;
  return /^2189\d{8}$/.test(d) ? d : '';
}

function truthy_(value) {
  return value === true || value === 1 || String(value).toUpperCase() === 'TRUE' || String(value) === '1';
}

function parseList_(value) {
  if (Array.isArray(value)) return value;
  try {
    var parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return String(value || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
  }
}

function b64urlText_(text) {
  return Utilities.base64EncodeWebSafe(String(text)).replace(/=+$/, '');
}

function hex_(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i++) out += ((bytes[i] & 0xff) + 0x100).toString(16).slice(1);
  return out;
}

function randomHex_(bytes) {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
}

function pad_(n) {
  return String(n).padStart(2, '0');
}

function today_() {
  return Utilities.formatDate(new Date(), 'GMT+2', 'yyyy-MM-dd');
}

function dayOf_(iso) {
  return Utilities.formatDate(new Date(iso), 'GMT+2', 'yyyy-MM-dd');
}

function monthsAhead_(date, months) {
  var d = new Date(date);
  if (isNaN(d.getTime())) return false;
  var limit = new Date();
  limit.setMonth(limit.getMonth() + months);
  return d <= limit;
}

function slug_(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\u0600-\u06ff-]/g, '').slice(0, 40);
}
