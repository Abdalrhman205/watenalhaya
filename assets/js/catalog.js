/* ===== product catalog ===== */
import { cfg } from './ui.js';

let cache = null;

function catalogKey() {
  return (cfg().session && cfg().session.catalogKey) || 'wl-catalog-v1';
}

export async function loadCatalog({ force = false } = {}) {
  if (cache && !force) return cache;
  try {
    const response = await fetch('data/catalog.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('catalog ' + response.status);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error('catalog shape');
    cache = list;
    try { localStorage.setItem(catalogKey(), JSON.stringify(list)); } catch { /* ignore quota */ }
    return list;
  } catch (error) {
    try {
      const offline = JSON.parse(localStorage.getItem(catalogKey()) || 'null');
      if (Array.isArray(offline)) {
        cache = offline;
        return offline;
      }
    } catch { /* ignore */ }
    throw error;
  }
}

export function activeProducts(list) {
  return (list || []).filter(p => p.active !== false && p.active !== 0);
}

export function imageUrl(product) {
  const image = String(product?.image || '');
  if (!image) return 'assets/logo.png';
  if (/^(https?:|data:|\/|assets\/)/.test(image)) return image;
  return 'assets/' + image + '.jpg';
}

export function categories(list) {
  return [...new Set((list || []).map(p => p.category).filter(Boolean))];
}

export function searchProducts(list, query = '', category = '') {
  const q = String(query).trim().toLowerCase();
  return (list || []).filter(p => {
    if (category && p.category !== category) return false;
    if (!q) return true;
    const hay = [p.name_en, p.name_ar, p.brand, p.category, p.dose, p.sku].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

export function bySku(list, sku) {
  return (list || []).find(p => p.sku === sku) || null;
}
