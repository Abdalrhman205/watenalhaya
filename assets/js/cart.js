/* ===== local cart ===== */
import { cfg } from './ui.js';

function key() {
  return (cfg().session && cfg().session.cartKey) || 'wl-cart-v1';
}

export function getCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(key()) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function save(cart) {
  localStorage.setItem(key(), JSON.stringify(cart));
  globalThis.dispatchEvent?.(new CustomEvent('wl-cart', { detail: cart }));
  return cart;
}

export function setQty(sku, qty) {
  const cart = getCart();
  const n = Math.max(0, Math.min(999, Number(qty) || 0));
  if (n === 0) delete cart[sku];
  else cart[sku] = n;
  return save(cart);
}

export function add(sku, qty = 1) {
  const cart = getCart();
  return setQty(sku, (Number(cart[sku]) || 0) + Math.max(1, Number(qty) || 1));
}

export function remove(sku) {
  return setQty(sku, 0);
}

export function clear() {
  return save({});
}

export function count(cart = getCart()) {
  return Object.values(cart).reduce((n, q) => n + Number(q || 0), 0);
}

export function lines(products, cart = getCart()) {
  return Object.entries(cart).map(([sku, qty]) => {
    const product = (products || []).find(p => p.sku === sku);
    return product ? { product, qty: Number(qty), total: Number(product.price_retail || 0) * Number(qty) } : null;
  }).filter(Boolean);
}

export function total(products, cart = getCart()) {
  return lines(products, cart).reduce((sum, line) => sum + line.total, 0);
}
