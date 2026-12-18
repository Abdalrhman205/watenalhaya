/* ===== API adapter =====
 * كل الصفحات تتحدث مع الخادم عبر هذا الملف فقط.
 * يمكن استبدال Apps Script لاحقاً بـ Supabase/Firebase دون لمس الصفحات.
 */
import { cfg } from './ui.js';

export class ApiError extends Error {
  constructor(code, message, details) {
    super(message || code);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }
}

export function isConfigured() {
  return Boolean(endpoint());
}

function endpoint() {
  const base = cfg().apiUrl || '';
  if (base) return base;
  const host = typeof location !== 'undefined' ? location.hostname : '';
  const local = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  return local ? (cfg().devApiUrl || '') : '';
}

/**
 * POST واحد إلى الخادم.
 * @param {string} action
 * @param {object} data
 * @param {{token?:string, timeout?:number}} options
 */
export async function call(action, data = {}, options = {}) {
  const payload = Object.assign({}, data, { action });
  if (options.token) payload.token = options.token;

  // نقطة حقن للاختبارات فقط؛ لا تُستخدم في الإنتاج.
  if (typeof globalThis.__WL_MOCK__ === 'function') {
    const mocked = await globalThis.__WL_MOCK__(action, payload);
    if (mocked && mocked.ok === false) {
      throw new ApiError(mocked.error || 'error', mocked.message || '', mocked);
    }
    return mocked;
  }

  if (!endpoint()) {
    throw new ApiError('config', 'الخادم غير مهيأ بعد.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout || 25000);
  let response;
  try {
    response = await fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'follow'
    });
  } catch (error) {
    throw new ApiError('network', 'تعذّر الاتصال بالخادم. تحقق من الإنترنت.', error);
  } finally {
    clearTimeout(timeout);
  }

  let body;
  try {
    body = await response.json();
  } catch (error) {
    throw new ApiError('server', 'رد غير صالح من الخادم.', error);
  }

  if (!body || body.ok !== true) {
    throw new ApiError(body?.error || 'server', body?.message || '', body);
  }
  return body;
}

export function publicCall(action, data = {}, options = {}) {
  return call(action, data, options);
}

export function authCall(action, data = {}, token = '', options = {}) {
  return call(action, data, Object.assign({}, options, { token }));
}
