import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, validPhone, orderNumber, esc } from '../../assets/js/ui.js';

test('يحوّل أرقام ليبيا إلى صيغة واتساب الدولية', () => {
  assert.equal(normalizePhone('0935471850'), '218935471850');
  assert.equal(normalizePhone('+218 93 547 1850'), '218935471850');
  assert.equal(normalizePhone('091 437 1515'), '218914371515');
  assert.equal(normalizePhone('00218 93 547 1850'), '218935471850');
});

test('يرفض الأرقام غير الصحيحة', () => {
  assert.equal(normalizePhone('12345'), '');
  assert.equal(normalizePhone(''), '');
  assert.equal(normalizePhone('218123456789'), '');
  assert.equal(validPhone('0935471850'), true);
  assert.equal(validPhone('123'), false);
});

test('رقم الطلب بالصيغة المطلوبة', () => {
  for (let i = 0; i < 20; i += 1) {
    assert.match(orderNumber(new Date(2026, 11, 18)), /^ORD-261218-[A-Z0-9]{4}$/);
  }
});

test('تهريب النصوص يمنع XSS', () => {
  assert.equal(esc('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  assert.equal(esc("'&'"), '&#39;&amp;&#39;');
});
