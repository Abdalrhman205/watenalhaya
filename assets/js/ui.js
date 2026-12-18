/* ===== shared UI helpers ===== */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export function cfg() {
  return globalThis.WL_CONFIG || {};
}

export function company() {
  return cfg().company || {};
}

export function money(value) {
  const n = Number(value || 0);
  return n.toLocaleString(cfg().locale || 'ar-LY') + ' ' + (cfg().currency || 'د.ل');
}

export function num(value) {
  return Number(value || 0).toLocaleString(cfg().locale || 'ar-LY');
}

export function fmtDate(value, withTime = false) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(cfg().locale || 'ar-LY', withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' });
}

export function todayISO(date = new Date()) {
  const d = new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** يحوّل أرقام ليبيا إلى صيغة 2189XXXXXXXX */
export function normalizePhone(value) {
  let d = String(value || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '218' + d.slice(1);
  else if (d.startsWith('9') && d.length === 9) d = '218' + d;
  return /^2189\d{8}$/.test(d) ? d : '';
}

export function validPhone(value) {
  return Boolean(normalizePhone(value));
}

export function waLink(text, phone = company().phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return 'https://wa.me/' + digits + (text ? '?text=' + encodeURIComponent(text) : '');
}

/** رقم طلب قابل للقراءة: ORD-YYMMDD-XXXX */
export function orderNumber(date = new Date()) {
  const d = new Date(date);
  const y = String(d.getFullYear()).slice(2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 4; i += 1) tail += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `ORD-${y}${m}${day}-${tail}`;
}

export function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

let toastTimer = null;
export function toast(message, ms = 2600) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
}

export function setBusy(button, busy, busyLabel = 'جارٍ…') {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    button.classList.add('is-busy');
    button.innerHTML = '<span class="spinner"></span><span>' + esc(busyLabel) + '</span>';
  } else {
    button.disabled = false;
    button.classList.remove('is-busy');
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
}

export function debounce(fn, ms = 220) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function param(name, url = location.search) {
  return new URLSearchParams(url).get(name);
}

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
