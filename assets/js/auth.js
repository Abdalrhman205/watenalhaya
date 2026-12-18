/* ===== session + roles ===== */
import { call } from './api.js';
import { cfg, esc } from './ui.js';

export const HOME = Object.freeze({
  manager: 'manager.html',
  merch: 'stock-visit.html',
  sales: 'pharmacy-order.html',
  pharmacy: 'pharmacy-order.html'
});

export const ROLE_LABEL = Object.freeze({
  manager: 'مدير',
  merch: 'مرشندايزر',
  sales: 'مندوب مبيعات',
  pharmacy: 'صيدلية'
});

export function homeFor(role) {
  return (cfg().pages && cfg().pages[role]) || HOME[role] || 'login.html';
}

function sessionKey() {
  return (cfg().session && cfg().session.key) || 'wl-session-v1';
}

export function getSession() {
  try {
    const raw = localStorage.getItem(sessionKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isExpired(session) {
  return Boolean(session && session.exp && Date.now() > Number(session.exp));
}

export function saveSession(data) {
  const session = {
    token: data.token,
    user: data.user || { username: data.username, name: data.name, role: data.role, pharmacyId: data.pharmacyId || '' },
    role: (data.user && data.user.role) || data.role || '',
    name: (data.user && data.user.name) || data.name || '',
    exp: data.exp || 0
  };
  localStorage.setItem(sessionKey(), JSON.stringify(session));
  return session;
}

export function clearSession() {
  localStorage.removeItem(sessionKey());
}

export async function login(username, password) {
  const result = await call('login', { username, password });
  if (!result.ok) return result;
  saveSession(result);
  return result;
}

export function logout(replace = true) {
  clearSession();
  const target = 'login.html';
  if (replace) location.replace(target);
  else location.assign(target);
}

export async function api(action, data = {}) {
  const session = getSession();
  return call(action, data, { token: session ? session.token : '' });
}

/**
 * حماية واجهة فقط — الخادم يعيد التحقق من الدور في كل طلب.
 */
export function requireRole(roles) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  const session = getSession();
  if (!session || !allowed.includes(session.role) || isExpired(session)) {
    const next = encodeURIComponent(location.pathname.split('/').pop() || 'index.html');
    location.replace('login.html?next=' + next);
    return null;
  }
  return session;
}

export function redirectIfLoggedIn(next = '') {
  const session = getSession();
  if (!session || isExpired(session)) return false;
  const allowed = next && next.split('/').pop();
  location.replace(allowed ? next : homeFor(session.role));
  return true;
}

export function mountUserBar(target = document.querySelector('.topbar')) {
  const session = getSession();
  if (!target || !session) return;
  if (target.querySelector('[data-user-bar]')) return;
  const bar = document.createElement('div');
  bar.dataset.userBar = '1';
  bar.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:var(--text-sm)';
  bar.innerHTML =
    '<span class="badge">' + esc(session.name || session.user?.username || '') + '</span>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button>';
  bar.querySelector('[data-logout]').addEventListener('click', () => logout());
  target.appendChild(bar);
}
