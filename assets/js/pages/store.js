import { call } from '../api.js';
import { $, esc, money, num, toast, setBusy, validPhone, orderNumber, waLink } from '../ui.js';
import { loadCatalog, searchProducts, categories } from '../catalog.js';
import { add, getCart, setQty, remove, clear, count, total } from '../cart.js';

const state = {
  products: [],
  category: '',
  query: '',
  current: null,
  qty: 1,
  orderId: '',
  orderTotal: 0
};

const CUSTOMER_KEY = 'wl-customer-v1';

/* ---------- data ---------- */

function normalizeList(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(value || '').split('|').map(x => x.trim()).filter(Boolean);
  }
}

function normalizeProduct(p) {
  return {
    sku: String(p.sku || p.id || ''),
    name_en: p.name_en || p.name || '',
    name_ar: p.name_ar || p.ar || '',
    brand: p.brand || 'Purelife Nutrition',
    category: p.category || '',
    size: p.size || p.qty || '',
    flavor: p.flavor || '',
    dose: p.dose || '',
    usage: p.usage || '',
    benefits: normalizeList(p.benefits),
    price_retail: Number(p.price_retail ?? p.price ?? 0),
    in_stock: p.in_stock === undefined ? true : Boolean(p.in_stock),
    image: p.image || ''
  };
}

function applyProducts(list) {
  state.products = list;
  renderCategories();
  renderProducts();
  renderCart();
  $('#statProducts').textContent = num(list.length);
  $('#statCategories').textContent = num(categories(list).length);
}

/* ---------- images ---------- */

function picture(product, { cls = '', alt = '', lazy = true } = {}) {
  const image = String(product.image || '');
  const text = alt || product.name_ar || '';
  const loading = lazy ? ' loading="lazy" decoding="async"' : ' decoding="async"';
  if (/^(https?:|data:|\/)/.test(image)) {
    return `<img class="${cls}" src="${esc(image)}" alt="${esc(text)}"${loading}>`;
  }
  const base = image.replace(/\.(jpe?g|png|webp)$/i, '');
  return `<picture><source srcset="assets/${esc(base)}.webp" type="image/webp">` +
    `<img class="${cls}" src="assets/${esc(base)}.jpg" alt="${esc(text)}"${loading}></picture>`;
}

/* ---------- catalog ---------- */

function filtered() {
  return searchProducts(state.products, state.query, state.category);
}

function renderCategories() {
  const all = state.products;
  const cats = categories(all);
  const chips = [''].concat(cats).map(cat => {
    const label = cat || 'الكل';
    const n = cat ? all.filter(p => p.category === cat).length : all.length;
    return `<button class="chip${state.category === cat ? ' is-active' : ''}" type="button" data-category="${esc(cat)}">${esc(label)} <span class="tiny">${num(n)}</span></button>`;
  }).join('');
  $('#categories').innerHTML = chips;
}

function cardHTML(p) {
  return `<article class="p-card">
    <button class="p-media" type="button" data-open="${esc(p.sku)}" aria-label="تفاصيل ${esc(p.name_ar)}">
      ${picture(p)}
      <span class="p-cat">${esc(p.category)}</span>
    </button>
    <div class="p-info">
      <h3 class="p-ar">${esc(p.name_ar)}</h3>
      <p class="p-en">${esc(p.name_en)}</p>
      <div class="p-meta">
        <span class="p-size">${esc(p.size || '')}</span>
        <span class="p-price">${num(p.price_retail)} <small>د.ل</small></span>
      </div>
      <button class="btn btn-lime p-add" type="button" data-add="${esc(p.sku)}">أضف للسلة +</button>
    </div>
  </article>`;
}

function renderProducts() {
  const list = filtered();
  const grid = $('#productGrid');
  if (!state.products.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1">لا توجد منتجات متاحة الآن. حاول تحديث الصفحة لاحقاً.</div>';
  } else if (!list.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1">لا يوجد منتج يطابق البحث. جرّب اسماً آخر أو فئة مختلفة.</div>';
  } else {
    grid.innerHTML = list.map(cardHTML).join('');
  }
  $('#catalogCount').textContent = state.products.length
    ? `${num(list.length)} من ${num(state.products.length)} منتجاً`
    : '';
}

function skeletons(n = 8) {
  $('#productGrid').innerHTML = Array.from({ length: n }, () =>
    '<div class="skeleton"><div class="sk-media"></div><div class="sk-line"></div><div class="sk-line short"></div></div>'
  ).join('');
}

/* ---------- product details ---------- */

function openProduct(sku) {
  const p = state.products.find(x => x.sku === sku);
  if (!p) return;
  state.current = p;
  state.qty = 1;
  $('#pMedia').innerHTML = picture(p, { lazy: false, alt: p.name_ar });
  $('#pCategory').textContent = p.category;
  $('#pName').textContent = p.name_ar;
  $('#pNameEn').textContent = p.name_en;
  $('#pSize').textContent = p.size || '—';
  $('#pPrice').textContent = money(p.price_retail);
  $('#qValue').textContent = '1';
  $('#pUsage').textContent = p.usage || '';
  $('#pUsageWrap').hidden = !p.usage;
  $('#pBenefits').innerHTML = p.benefits.map(b => `<li>${esc(b)}</li>`).join('');
  $('#pBenefitsWrap').hidden = !p.benefits.length;
  openLayer('#productOverlay');
  $('#productClose').focus();
}

/* ---------- cart ---------- */

function cartLines() {
  const cart = getCart();
  return Object.entries(cart).map(([sku, qty]) => {
    const product = state.products.find(p => p.sku === sku);
    return product ? { product, qty: Number(qty) } : null;
  }).filter(Boolean);
}

function renderCart() {
  const lines = cartLines();
  const cart = getCart();
  const n = count(cart);
  const sum = total(state.products, cart);
  $('#cartCount').textContent = num(n);
  $('#cartTotal').textContent = money(sum);
  $('#cartBody').innerHTML = lines.length ? lines.map(({ product, qty }) => `
    <div class="cart-line" data-line="${esc(product.sku)}">
      <div class="cart-thumb">${picture(product, { lazy: true })}</div>
      <div>
        <h3>${esc(product.name_ar)}</h3>
        <small>${money(product.price_retail)} × ${num(qty)}</small>
        <div class="qty" style="margin-top:6px">
          <button type="button" data-minus="${esc(product.sku)}" aria-label="تقليل الكمية">−</button>
          <strong>${num(qty)}</strong>
          <button type="button" data-plus="${esc(product.sku)}" aria-label="زيادة الكمية">+</button>
        </div>
        <button class="line-remove" type="button" data-remove="${esc(product.sku)}">إزالة</button>
      </div>
      <span class="line-total">${money(product.price_retail * qty)}</span>
    </div>`).join('') : `
    <div class="cart-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 7h12l-1.2 12H7.2L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
      <b>سلتك فارغة</b>
      <span class="small">أضف منتجاً من الأعلى ليظهر هنا.</span>
    </div>`;
  $('#checkoutBtn').disabled = !lines.length;
  $('#miniCart').classList.toggle('is-show', n > 0 && !$('#cartDrawer').classList.contains('is-open'));
  $('#miniCount').textContent = num(n);
  $('#miniTotal').textContent = money(sum);
}

function addToCart(sku) {
  add(sku, 1);
  renderCart();
  toast('أُضيف إلى السلة');
}

/* ---------- layers ---------- */

function anyLayerOpen() {
  return document.querySelector('.overlay.is-open') || $('#cartDrawer').classList.contains('is-open');
}

function lockScroll() {
  document.body.classList.toggle('no-scroll', Boolean(anyLayerOpen()));
}

function openLayer(selector) {
  const el = typeof selector === 'string' ? $(selector) : selector;
  if (!el) return;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  lockScroll();
}

function closeLayer(selector) {
  const el = typeof selector === 'string' ? $(selector) : selector;
  if (!el) return;
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
  lockScroll();
}

function openCart() {
  $('#cartDrawer').classList.add('is-open');
  $('#cartDrawer').setAttribute('aria-hidden', 'false');
  $('#cartOverlay').classList.add('is-open');
  $('#miniCart').classList.remove('is-show');
  lockScroll();
  $('#cartClose').focus();
}

function closeCart() {
  $('#cartDrawer').classList.remove('is-open');
  $('#cartDrawer').setAttribute('aria-hidden', 'true');
  $('#cartOverlay').classList.remove('is-open');
  lockScroll();
  renderCart();
}

/* ---------- checkout ---------- */

function checkoutSummary() {
  const lines = cartLines();
  const sum = total(state.products, getCart());
  $('#checkoutSummary').innerHTML = lines.map(({ product, qty }) =>
    `<div class="line"><span>${esc(product.name_ar)} × ${num(qty)}</span><b>${money(product.price_retail * qty)}</b></div>`
  ).join('') + `<div class="line grand"><span>الإجمالي</span><b>${money(sum)}</b></div>`;
}

function customer() {
  try { return JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '{}'); } catch { return {}; }
}

function openCheckout() {
  if (!cartLines().length) { toast('السلة فارغة'); return; }
  state.orderId = '';
  $('#checkoutError').textContent = '';
  checkoutSummary();
  const saved = customer();
  if (saved.name) $('#buyerName').value = saved.name;
  if (saved.phone) $('#buyerPhone').value = saved.phone;
  if (saved.area) $('#buyerArea').value = saved.area;
  if (saved.address) $('#buyerAddress').value = saved.address;
  closeCart();
  openLayer('#checkoutOverlay');
  $('#buyerName').focus();
}

function orderMessage(result) {
  const lines = cartLines();
  const data = new FormData($('#checkoutForm'));
  return [
    'طلب جديد من وطن الحياة',
    'رقم الطلب: ' + result.id,
    'الاسم: ' + data.get('name'),
    'الهاتف: ' + data.get('phone'),
    'المدينة/المنطقة: ' + data.get('area'),
    'العنوان: ' + data.get('address'),
    'الدفع: ' + data.get('payment'),
    'المنتجات:',
    ...lines.map(({ product, qty }) => `• ${product.name_ar} × ${qty} = ${money(product.price_retail * qty)}`),
    'الإجمالي: ' + money(result.total),
    data.get('note') ? 'ملاحظة: ' + data.get('note') : ''
  ].filter(Boolean).join('\n');
}

async function submitOrder(event) {
  event.preventDefault();
  const button = $('#submitOrder');
  const errorBox = $('#checkoutError');
  errorBox.textContent = '';

  const data = new FormData(event.currentTarget);
  const name = String(data.get('name') || '').trim();
  const phone = String(data.get('phone') || '').trim();
  const area = String(data.get('area') || '').trim();
  const address = String(data.get('address') || '').trim();
  const payment = String(data.get('payment') || '');
  const note = String(data.get('note') || '').trim();

  if (name.length < 2) { errorBox.textContent = 'أدخل الاسم الكامل.'; $('#buyerName').focus(); return; }
  if (!validPhone(phone)) { errorBox.textContent = 'رقم الهاتف غير صحيح. استخدم 09X XXX XXXX أو +218…'; $('#buyerPhone').focus(); return; }
  if (area.length < 2) { errorBox.textContent = 'أدخل المدينة أو المنطقة.'; $('#buyerArea').focus(); return; }
  if (address.length < 4) { errorBox.textContent = 'أدخل عنوان التوصيل بالتفصيل.'; $('#buyerAddress').focus(); return; }

  const items = Object.entries(getCart()).map(([sku, qty]) => ({ sku, qty: Number(qty) }));
  if (!items.length) { errorBox.textContent = 'السلة فارغة.'; return; }

  if (!state.orderId) state.orderId = orderNumber();
  setBusy(button, true, 'جارٍ إرسال الطلب…');
  try {
    const result = await call('placeOrder', {
      id: state.orderId,
      name, phone, area, address, payment, note, items
    });
    state.orderTotal = Number(result.total || 0);
    const message = orderMessage(result);
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone, area, address }));
    clear();
    renderCart();
    closeLayer('#checkoutOverlay');
    $('#doneNumber').textContent = result.id;
    $('#doneTotal').textContent = money(result.total);
    $('#doneWa').href = waLink(message);
    $('#doneNote').textContent = payment === 'تحويل مصرفي'
      ? 'سيتواصل معك الفريق عبر واتساب ببيانات التحويل المصرفي لتأكيد الطلب.'
      : 'سيتواصل معك الفريق عبر واتساب لتأكيد التوفر والتوصيل.';
    openLayer('#doneOverlay');
    state.orderId = '';
  } catch (error) {
    const code = String(error.code || '');
    if (code === 'network') errorBox.textContent = 'تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.';
    else if (code.startsWith('validation')) errorBox.textContent = error.message || 'تحقق من بيانات الطلب.';
    else errorBox.textContent = 'تعذّر إرسال الطلب الآن. حاول مرة أخرى.';
  } finally {
    setBusy(button, false);
  }
}

/* ---------- events ---------- */

function bind() {
  $('#search').addEventListener('input', event => {
    state.query = event.target.value;
    renderProducts();
  });

  $('#categories').addEventListener('click', event => {
    const chip = event.target.closest('[data-category]');
    if (!chip) return;
    state.category = chip.dataset.category;
    renderCategories();
    renderProducts();
  });

  $('#productGrid').addEventListener('click', event => {
    const addBtn = event.target.closest('[data-add]');
    if (addBtn) { addToCart(addBtn.dataset.add); return; }
    const openBtn = event.target.closest('[data-open]');
    if (openBtn) openProduct(openBtn.dataset.open);
  });

  $('#productClose').addEventListener('click', () => closeLayer('#productOverlay'));
  $('#productOverlay').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeLayer('#productOverlay');
  });
  $('#qMinus').addEventListener('click', () => {
    state.qty = Math.max(1, state.qty - 1);
    $('#qValue').textContent = num(state.qty);
  });
  $('#qPlus').addEventListener('click', () => {
    state.qty = Math.min(999, state.qty + 1);
    $('#qValue').textContent = num(state.qty);
  });
  $('#pAdd').addEventListener('click', () => {
    if (!state.current) return;
    add(state.current.sku, state.qty);
    renderCart();
    toast('أُضيف إلى السلة');
    closeLayer('#productOverlay');
  });

  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  $('#cartOverlay').addEventListener('click', closeCart);
  $('#cartBody').addEventListener('click', event => {
    const plus = event.target.closest('[data-plus]');
    const minus = event.target.closest('[data-minus]');
    const del = event.target.closest('[data-remove]');
    if (plus) { const c = getCart(); setQty(plus.dataset.plus, Number(c[plus.dataset.plus] || 0) + 1); renderCart(); }
    if (minus) { const c = getCart(); setQty(minus.dataset.minus, Number(c[minus.dataset.minus] || 0) - 1); renderCart(); }
    if (del) { remove(del.dataset.remove); renderCart(); }
  });

  $('#checkoutBtn').addEventListener('click', openCheckout);
  $('#miniCheckout').addEventListener('click', openCheckout);
  $('#miniCart').addEventListener('click', event => {
    if (!event.target.closest('button')) openCart();
  });
  $('#checkoutClose').addEventListener('click', () => closeLayer('#checkoutOverlay'));
  $('#checkoutOverlay').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeLayer('#checkoutOverlay');
  });
  $('#checkoutForm').addEventListener('submit', submitOrder);
  $('#doneContinue').addEventListener('click', () => {
    closeLayer('#doneOverlay');
    document.querySelector('#products').scrollIntoView({ behavior: 'smooth' });
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if ($('#doneOverlay').classList.contains('is-open')) closeLayer('#doneOverlay');
    else if ($('#checkoutOverlay').classList.contains('is-open')) closeLayer('#checkoutOverlay');
    else if ($('#productOverlay').classList.contains('is-open')) closeLayer('#productOverlay');
    else if ($('#cartDrawer').classList.contains('is-open')) closeCart();
  });

  globalThis.addEventListener?.('wl-cart', renderCart);
}

/* ---------- init ---------- */

async function init() {
  renderCart();
  bind();
  skeletons();
  // اعرض النسخة المحلية فوراً، ثم حدّثها من الخادم عند وصولها.
  try {
    const local = await loadCatalog();
    const list = (local || []).map(normalizeProduct).filter(p => p.sku);
    if (list.length) applyProducts(list);
  } catch { /* ignore */ }
  try {
    const result = await call('products');
    const list = (result.products || []).map(normalizeProduct).filter(p => p.sku);
    if (list.length) applyProducts(list);
  } catch { /* keep the local copy */ }
  if (!state.products.length) {
    $('#productGrid').innerHTML = '<div class="empty" style="grid-column:1/-1">تعذّر تحميل المنتجات. تحقق من الإنترنت ثم حدّث الصفحة.</div>';
  }
}

init();
