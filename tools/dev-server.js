/**
 * خادم تطوير محلي: يقدّم الملفات الثابتة + API وهمي بنفس عقد Apps Script.
 * ليس للنشر. التشغيل: npm run dev ثم افتح http://127.0.0.1:4173/
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4173);

const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog.json'), 'utf8'));

const pharmacies = [
  { id: 'noor', name: 'صيدلية النور', area: 'طرابلس، حي الأندلس', address: 'شارع الجمهورية، بجانب مصرف الوحدة', phone: '0910000001', owner: 'د. سارة', active: true },
  { id: 'shifa', name: 'صيدلية الشفاء', area: 'طرابلس، المقرّحي', address: 'طريق المطار، مقابل مركز الشفاء', phone: '0910000002', owner: 'د. أحمد', active: true }
];

const users = {
  manager: { username: 'manager', name: 'مدير النظام', role: 'manager', password: 'manager1234', active: true, pharmacyId: '' },
  merch: { username: 'merch', name: 'مرشندايزر تجريبي', role: 'merch', password: 'merch1234', active: true, pharmacyId: '' },
  sales: { username: 'sales', name: 'مندوب المبيعات', role: 'sales', password: 'sales1234', active: true, pharmacyId: '' },
  pharmacy: { username: 'pharmacy', name: 'صيدلية النور', role: 'pharmacy', password: 'pharmacy1234', active: true, pharmacyId: 'noor' }
};

const db = { orders: [], visits: [], dayReports: [] };
const tokens = new Map();

function publicUser(user) {
  return { username: user.username, name: user.name, role: user.role, pharmacyId: user.pharmacyId || '' };
}

function userFromToken(token) {
  const username = tokens.get(String(token || ''));
  const user = username && users[username];
  if (!user || !user.active) throw new Error('AUTH:');
  return user;
}

function moneyTotal(items, wholesale) {
  return items.reduce((sum, item) => {
    const product = catalog.find(p => p.sku === item.sku);
    if (!product) throw new Error('VALIDATION:منتج غير متاح');
    const qty = Math.floor(Number(item.qty || 0));
    if (!qty || qty < 1 || qty > 999) throw new Error('VALIDATION:كمية غير صحيحة');
    const price = wholesale && Number(product.price_wholesale) > 0 ? product.price_wholesale : product.price_retail;
    return sum + price * qty;
  }, 0);
}

function handle(req) {
  const action = String(req.action || '');
  let user = null;
  if (req.token) user = userFromToken(req.token);

  if (action === 'login') {
    const username = String(req.username || '').trim().toLowerCase();
    const candidate = users[username];
    if (!candidate || !candidate.active || candidate.password !== String(req.password || '')) throw new Error('AUTH:');
    const token = username + '-' + Date.now().toString(36);
    tokens.set(token, username);
    return { token, user: publicUser(candidate), exp: Date.now() + 86400000 };
  }

  if (action === 'products') {
    const wholesale = user && ['pharmacy', 'sales', 'manager'].includes(user.role);
    return { products: catalog.map(p => Object.assign({}, p, { price_wholesale: wholesale ? p.price_wholesale : 0 })) };
  }

  if (action === 'placeOrder' || action === 'placePharmacyOrder') {
    if (action === 'placePharmacyOrder' && (!user || !['pharmacy', 'sales'].includes(user.role))) throw new Error('FORBIDDEN:');
    const items = Array.isArray(req.items) ? req.items : [];
    if (!items.length) throw new Error('VALIDATION:أضف منتجاً واحداً على الأقل');
    if (!/^2189\d{8}$/.test(String(req.phone || '').replace(/\D/g, '').replace(/^0/, '218'))) throw new Error('VALIDATION:رقم الهاتف غير صحيح');
    const wholesale = Boolean(user && user.role === 'pharmacy');
    const total = moneyTotal(items, wholesale);
    const id = String(req.id || 'ORD-' + Date.now().toString().slice(-6) + '-DEV1');
    const existing = db.orders.find(o => o.id === id);
    if (existing) return { id, total: existing.total, status: existing.status, duplicate: true };
    const order = {
      id, time: new Date().toISOString(), channel: user ? (user.role === 'pharmacy' ? 'pharmacy' : 'sales') : 'web',
      name: req.name || (user ? user.name : 'زبون'), phone: req.phone, area: req.area || '',
      address: req.address || '', payment: req.payment || 'نقداً عند الاستلام', items,
      total, status: 'جديد', note: req.note || '', by: user ? user.username : '', pharmacyId: user ? user.pharmacyId : ''
    };
    db.orders.unshift(order);
    return { id, total, status: 'جديد' };
  }

  if (action === 'myOrders') {
    if (!user || !['pharmacy', 'sales'].includes(user.role)) throw new Error('FORBIDDEN:');
    const list = db.orders.filter(o => user.role === 'pharmacy' ? o.pharmacyId === user.pharmacyId : o.by === user.username);
    return { orders: list };
  }

  if (action === 'me') {
    if (!user) throw new Error('AUTH:');
    return { user: publicUser(user) };
  }

  // بقية العمليات للمراحل القادمة: تُرجع نجاحاً شكلياً في التطوير.
  if (['pharmacies'].includes(action)) return { pharmacies };
  if (action === 'saveVisit') { const v = Object.assign({ id: req.id || 'v-' + Date.now(), time: new Date().toISOString(), merchUser: user?.username || '', status: 'بانتظار المراجعة' }, req); db.visits.unshift(v); return { id: v.id, status: v.status }; }
  if (action === 'saveDayReport') { const r = Object.assign({ id: req.id || 'd-' + Date.now(), date: req.date || new Date().toISOString().slice(0, 10), merchUser: user?.username || '' }, req); db.dayReports.unshift(r); return { id: r.id }; }
  if (action === 'reports') return { reports: db.visits };
  if (action === 'orders') return { orders: db.orders };
  if (action === 'users') return { users: Object.values(users).map(publicUser) };
  if (action === 'stats') return { orders: db.orders.length, visits: db.visits.length, products: catalog.length, users: Object.keys(users).length };
  if (action === 'photo') return { data: '' };
  if (['setOrderStatus', 'setVisitStatus', 'saveUser', 'savePharmacy', 'saveProduct'].includes(action)) return { ok: true };
  throw new Error('VALIDATION:عملية غير معروفة');
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8'
};

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + req.headers.host);

  if (req.method === 'POST' && url.pathname === '/api') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const result = handle(payload);
        sendJson(res, 200, Object.assign({ ok: true }, result));
      } catch (error) {
        console.error('[dev-api]', error);
        const message = String(error.message || error);
        if (message.startsWith('AUTH:')) return sendJson(res, 200, { ok: false, error: 'auth' });
        if (message.startsWith('FORBIDDEN:')) return sendJson(res, 200, { ok: false, error: 'forbidden' });
        if (message.startsWith('VALIDATION:')) return sendJson(res, 200, { ok: false, error: 'validation:' + message.slice(11) });
        sendJson(res, 200, { ok: false, error: 'server' });
      }
    });
    return;
  }

  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/login.html';
  const file = path.resolve(ROOT, '.' + pathname);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('غير موجود'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Watan Alhaya dev server: http://127.0.0.1:' + PORT + '/');
  console.log('Demo accounts:');
  Object.values(users).forEach(u => console.log('  ' + u.username + ' / ' + u.password + '  (' + u.role + ')'));
});
