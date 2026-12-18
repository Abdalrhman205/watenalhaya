import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key)
};
globalThis.dispatchEvent = () => true;

const cart = await import('../../assets/js/cart.js');
const products = [
  { sku: 'a', price_retail: 100 },
  { sku: 'b', price_retail: 50 }
];

test('إضافة وتعديل وحذف عناصر السلة', () => {
  cart.clear();
  cart.add('a', 2);
  cart.add('b', 1);
  assert.deepEqual(cart.getCart(), { a: 2, b: 1 });
  assert.equal(cart.count(), 3);

  cart.setQty('a', 5);
  assert.equal(cart.getCart().a, 5);

  cart.remove('b');
  assert.equal(cart.getCart().b, undefined);
});

test('حساب الإجمالي من أسعار المنتجات', () => {
  cart.clear();
  cart.add('a', 2);
  cart.add('b', 3);
  assert.equal(cart.total(products), 350);
  const lines = cart.lines(products);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].total, 200);
});

test('الكمية لا تقل عن صفر ولا تتجاوز الحد', () => {
  cart.clear();
  cart.setQty('a', -5);
  assert.equal(cart.getCart().a, undefined);
  cart.setQty('a', 5000);
  assert.equal(cart.getCart().a, 999);
});
