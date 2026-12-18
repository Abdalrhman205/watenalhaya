import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const catalog = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../data/catalog.json'), 'utf8'));

async function mockStore(page, { failProducts = false } = {}) {
  await page.addInitScript(({ products, failProducts }) => {
    window.__WL_MOCK__ = async (action, payload) => {
      if (action === 'products') {
        if (failProducts) return { ok: false, error: 'server' };
        return { ok: true, products };
      }
      if (action === 'placeOrder') {
        window.__lastOrder = payload;
        const total = payload.items.reduce((sum, item) => {
          const product = products.find(p => p.sku === item.sku);
          return sum + (product ? product.price_retail * item.qty : 0);
        }, 0);
        return { ok: true, id: payload.id, total, status: 'جديد' };
      }
      return { ok: true };
    };
  }, { products: catalog, failProducts });
}

test('المتجر يعرض 30 منتجاً بلا نصوص داخلية أو صلاحيات', async ({ page }) => {
  await mockStore(page);
  await page.goto('/index.html');
  await expect(page.locator('.p-card')).toHaveCount(30);
  await expect(page.locator('#catalogCount')).toContainText('30');

  const text = await page.locator('body').innerText();
  for (const forbidden of ['صفحة المصدر', 'تاريخ الانتهاء', 'ملف الكتالوج', 'لم أتمكن', 'الريل', 'وضع التجربة', 'صفحة 1', '2027-']) {
    expect(text).not.toContain(forbidden);
  }
});

test('يعرض الكتالوج المحلي حتى لو فشل الخادم', async ({ page }) => {
  await mockStore(page, { failProducts: true });
  await page.goto('/index.html');
  await expect(page.locator('.p-card')).toHaveCount(30);
});

test('إضافة 3 منتجات وتغيير كمية وإرسال الطلب في 5 نقرات', async ({ page }) => {
  await mockStore(page);
  await page.goto('/index.html');
  const cards = page.locator('.p-card');
  await expect(cards).toHaveCount(30);

  const firstAdd = cards.nth(0).locator('[data-add]');
  const secondAdd = cards.nth(1).locator('[data-add]');
  await firstAdd.click();   // 1
  await firstAdd.click();   // 2 (الكمية صارت 2)
  await secondAdd.click();  // 3
  await page.locator('#miniCheckout').click(); // 4

  await expect(page.locator('#checkoutOverlay')).toHaveClass(/is-open/);
  await page.fill('#buyerName', 'زبون اختبار');
  await page.fill('#buyerPhone', '0935471850');
  await page.fill('#buyerArea', 'طرابلس');
  await page.fill('#buyerAddress', 'شارع الاختبار، بجانب المسجد');
  await page.locator('#submitOrder').click(); // 5

  await expect(page.locator('#doneOverlay')).toHaveClass(/is-open/);
  await expect(page.locator('#doneNumber')).toHaveText(/^ORD-\d{6}-[A-Z0-9]{4}$/);
  await expect(page.locator('#doneWa')).toHaveAttribute('href', /^https:\/\/wa\.me\/218935471850\?text=/);

  const order = await page.evaluate(() => window.__lastOrder);
  expect(order.items).toHaveLength(2);
  expect(order.items[0].qty).toBe(2);
  expect(order.phone).toBe('0935471850');
  expect(order.payment).toBe('نقداً عند الاستلام');
});

test('رقم هاتف خاطئ يُرفض ولا يُرسل الطلب', async ({ page }) => {
  await mockStore(page);
  await page.goto('/index.html');
  await page.locator('.p-card').first().locator('[data-add]').click();
  await page.locator('#miniCheckout').click();
  await page.fill('#buyerName', 'زبون');
  await page.fill('#buyerPhone', '123');
  await page.fill('#buyerArea', 'طرابلس');
  await page.fill('#buyerAddress', 'عنوان تجريبي');
  await page.locator('#submitOrder').click();
  await expect(page.locator('#checkoutError')).toContainText('رقم الهاتف');
  expect(await page.evaluate(() => window.__lastOrder)).toBeUndefined();
});

test('نافذة التفاصيل تعرض الاستخدام والفوائد وتضيف للسلة', async ({ page }) => {
  await mockStore(page);
  await page.goto('/index.html');
  await page.locator('.p-card').first().locator('[data-open]').click();
  await expect(page.locator('#productOverlay')).toHaveClass(/is-open/);
  await expect(page.locator('#pName')).not.toBeEmpty();
  await expect(page.locator('#pSize')).not.toHaveText('—');
  await page.locator('#qPlus').click();
  await expect(page.locator('#qValue')).toHaveText('2');
  await page.locator('#pAdd').click();
  await expect(page.locator('#cartCount')).toHaveText('2');
});

test('جوال 360px: لا تمرير أفقي', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await mockStore(page);
  await page.goto('/index.html');
  await expect(page.locator('.p-card')).toHaveCount(30);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
});
