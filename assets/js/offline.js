/* ===== offline outbox (IndexedDB, localStorage fallback) ===== */
import { cfg } from './ui.js';

const DB_NAME = 'wl-offline';
const DB_VERSION = 1;
const STORE = 'outbox';

function fallbackKey() {
  return (cfg().session && cfg().session.outbox) || 'wl-outbox';
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('no-indexeddb'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const store = transaction.objectStore(STORE);
    let result;
    try { result = fn(store); } catch (error) { reject(error); return; }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
  });
}

function readFallback() {
  try { return JSON.parse(localStorage.getItem(fallbackKey()) || '[]'); } catch { return []; }
}

function writeFallback(list) {
  localStorage.setItem(fallbackKey(), JSON.stringify(list));
}

export async function enqueue(item) {
  const entry = Object.assign({ createdAt: new Date().toISOString() }, item);
  if (!entry.id) entry.id = 'q-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  try {
    const db = await openDb();
    await tx(db, 'readwrite', store => store.put(entry));
  } catch {
    const list = readFallback();
    list.push(entry);
    writeFallback(list);
  }
  return entry;
}

export async function list() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return readFallback();
  }
}

export async function remove(id) {
  try {
    const db = await openDb();
    await tx(db, 'readwrite', store => store.delete(id));
  } catch {
    writeFallback(readFallback().filter(x => x.id !== id));
  }
}

export async function count() {
  return (await list()).length;
}

/**
 * يحاول إرسال كل عنصر عبر sender(item). يتوقف عند أول فشل شبكي.
 * @returns {Promise<{sent:number, pending:number}>}
 */
export async function sync(sender) {
  const items = await list();
  let sent = 0;
  for (const item of items) {
    try {
      await sender(item);
      await remove(item.id);
      sent += 1;
    } catch (error) {
      if (error && (error.code === 'auth' || error.code === 'forbidden' || String(error.code).startsWith('validation'))) {
        // خطأ دائم: أخرجه من الصندوق حتى لا يعلق للأبد، وأبلغ المستخدم.
        await remove(item.id);
        globalThis.dispatchEvent?.(new CustomEvent('wl-outbox-rejected', { detail: { item, error } }));
        continue;
      }
      break;
    }
  }
  const pending = await count();
  globalThis.dispatchEvent?.(new CustomEvent('wl-outbox', { detail: { sent, pending } }));
  return { sent, pending };
}
