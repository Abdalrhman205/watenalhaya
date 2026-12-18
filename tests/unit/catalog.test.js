import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/catalog.json'), 'utf8'));

test('الكتالوج 30 منتجاً بمعرّفات فريدة', () => {
  assert.equal(catalog.length, 30);
  assert.equal(new Set(catalog.map(p => p.sku)).size, 30);
});

test('كل منتج يحمل الحقول المطلوبة', () => {
  const required = ['sku', 'name_en', 'name_ar', 'brand', 'category', 'size', 'price_retail', 'in_stock', 'image', 'active', 'sort'];
  for (const product of catalog) {
    for (const key of required) {
      assert.ok(Object.hasOwn(product, key), `${product.sku} missing ${key}`);
    }
    assert.equal(typeof product.price_retail, 'number');
    assert.ok(product.price_retail >= 0);
    assert.ok(Array.isArray(product.benefits));
  }
});

test('لا توجد بيانات صلاحية أو صفحات مصدر في كتالوج المتجر', () => {
  for (const product of catalog) {
    assert.equal('expiry' in product, false, product.sku);
    assert.equal('page' in product, false, product.sku);
  }
});

test('كل صورة منتج موجودة على القرص', () => {
  for (const product of catalog) {
    const file = path.join(root, 'assets', product.image + '.jpg');
    assert.ok(fs.existsSync(file), `missing image ${product.image}`);
    const webp = path.join(root, 'assets', product.image + '.webp');
    assert.ok(fs.existsSync(webp), `missing webp ${product.image}`);
    assert.ok(fs.statSync(webp).size <= 120 * 1024, `webp too large ${product.image}`);
  }
});

test('لا تُضمَّن بيانات المنتجات داخل صفحات HTML في الجذر', () => {
  const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.equal(/const (PRODUCTS|CATALOG)\s*=/.test(html), false, page);
  }
});
