import { login, redirectIfLoggedIn, homeFor, getSession } from '../auth.js';
import { $, param, setBusy } from '../ui.js';

const form = $('#loginForm');
const errorBox = $('#loginError');
const button = $('#loginBtn');

function safeNext(session) {
  const next = param('next');
  if (!next) return '';
  if (/^(https?:)?\/\//i.test(next) || next.includes('..')) return '';
  const clean = next.split('/').pop();
  if (!/^[a-z0-9-]+\.html$/i.test(clean)) return '';
  const home = homeFor(session.role);
  const allowed = [home, 'index.html'];
  if (session.role === 'manager') allowed.push('manager.html', 'stock-visit.html', 'pharmacy-order.html');
  return allowed.includes(clean) ? clean : '';
}

function messageFor(error) {
  const code = error?.code || '';
  if (code === 'auth') return 'اسم المستخدم أو كلمة السر غير صحيحة.';
  if (code === 'locked') return 'تم القفل 15 دقيقة بعد محاولات خاطئة.';
  if (code === 'network') return 'تعذّر الاتصال. تحقق من الإنترنت وحاول مجدداً.';
  if (code === 'config') return 'النظام غير مهيأ بعد. تواصل مع المدير.';
  if (String(code).startsWith('validation')) return error.message || 'تحقق من البيانات المدخلة.';
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}

if (!redirectIfLoggedIn(param('next') || '')) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    errorBox.textContent = '';
    const username = $('#username').value.trim();
    const password = $('#password').value;
    if (!username || !password) {
      errorBox.textContent = 'أدخل اسم المستخدم وكلمة السر.';
      (!username ? $('#username') : $('#password')).focus();
      return;
    }
    setBusy(button, true, 'جارٍ الدخول…');
    try {
      const result = await login(username, password);
      if (!result.ok) {
        errorBox.textContent = result.error === 'locked'
          ? 'تم القفل 15 دقيقة بعد محاولات خاطئة.'
          : 'اسم المستخدم أو كلمة السر غير صحيحة.';
        return;
      }
      const session = getSession();
      location.replace(safeNext(session) || homeFor(session.role));
    } catch (error) {
      errorBox.textContent = messageFor(error);
    } finally {
      setBusy(button, false);
    }
  });
}
