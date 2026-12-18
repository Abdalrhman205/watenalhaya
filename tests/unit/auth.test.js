import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME, ROLE_LABEL, homeFor } from '../../assets/js/auth.js';

test('كل دور له صفحة رئيسية', () => {
  assert.deepEqual(HOME, {
    manager: 'manager.html',
    merch: 'stock-visit.html',
    sales: 'pharmacy-order.html',
    pharmacy: 'pharmacy-order.html'
  });
  assert.equal(homeFor('manager'), 'manager.html');
  assert.equal(homeFor('pharmacy'), 'pharmacy-order.html');
});

test('تسميات الأدوار بالعربية', () => {
  assert.equal(ROLE_LABEL.manager, 'مدير');
  assert.equal(ROLE_LABEL.merch, 'مرشندايزر');
  assert.equal(ROLE_LABEL.sales, 'مندوب مبيعات');
  assert.equal(ROLE_LABEL.pharmacy, 'صيدلية');
});
