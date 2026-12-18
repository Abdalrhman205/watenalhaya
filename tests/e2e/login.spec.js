import { test, expect } from '@playwright/test';

function mockApi(page) {
  return page.addInitScript(() => {
    window.__WL_MOCK__ = async (action, payload) => {
      if (action !== 'login') return { ok: true };
      if (payload.username === 'locked') return { ok: false, error: 'locked' };
      const accounts = {
        manager: { password: 'secret123', role: 'manager', name: 'مدير النظام' },
        pharmacy: { password: 'secret123', role: 'pharmacy', name: 'صيدلية النور' },
        merch: { password: 'secret123', role: 'merch', name: 'مرشندايزر' }
      };
      const account = accounts[payload.username];
      if (account && account.password === payload.password) {
        return {
          ok: true,
          token: 'test-token',
          user: { username: payload.username, name: account.name, role: account.role, pharmacyId: '' },
          exp: Date.now() + 3600000
        };
      }
      return { ok: false, error: 'auth' };
    };
  });
}

async function stubRolePages(page) {
  for (const path of ['manager.html', 'pharmacy-order.html', 'stock-visit.html']) {
    await page.route('**/' + path, route => route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + path + '</title></head><body><h1>' + path + '</h1></body></html>'
    }));
  }
}

test('صفحة الدخول تعمل وتُظهر الحقول', async ({ page }) => {
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto('/login.html');
  await expect(page.locator('#loginTitle')).toHaveText('دخول الفريق');
  await expect(page.locator('#username')).toBeVisible();
  await expect(page.locator('#password')).toBeVisible();
  await expect(page.locator('#loginBtn')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('بيانات خاطئة تُظهر رسالة ولا تغادر الصفحة', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login.html');
  await page.fill('#username', 'manager');
  await page.fill('#password', 'wrong-pass');
  await page.click('#loginBtn');
  await expect(page.locator('#loginError')).toHaveText('اسم المستخدم أو كلمة السر غير صحيحة.');
  await expect(page).toHaveURL(/login\.html/);
});

test('المدير يُحوَّل إلى لوحة المدير', async ({ page }) => {
  await mockApi(page);
  await stubRolePages(page);
  await page.goto('/login.html');
  await page.fill('#username', 'manager');
  await page.fill('#password', 'secret123');
  await page.click('#loginBtn');
  await expect(page).toHaveURL(/manager\.html$/);
});

test('الصيدلية تُحوَّل إلى صفحة طلبات الصيدلية', async ({ page }) => {
  await mockApi(page);
  await stubRolePages(page);
  await page.goto('/login.html');
  await page.fill('#username', 'pharmacy');
  await page.fill('#password', 'secret123');
  await page.click('#loginBtn');
  await expect(page).toHaveURL(/pharmacy-order\.html$/);
});

test('الدور لا يستطيع فتح صفحة دور آخر عبر next', async ({ page }) => {
  await mockApi(page);
  await stubRolePages(page);
  await page.goto('/login.html?next=manager.html');
  await page.fill('#username', 'pharmacy');
  await page.fill('#password', 'secret123');
  await page.click('#loginBtn');
  await expect(page).toHaveURL(/pharmacy-order\.html$/);
});

test('القفل بعد المحاولات يُظهر رسالة واضحة', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login.html');
  await page.fill('#username', 'locked');
  await page.fill('#password', 'whatever');
  await page.click('#loginBtn');
  await expect(page.locator('#loginError')).toHaveText('تم القفل 15 دقيقة بعد محاولات خاطئة.');
});

test('شاشة الجوال: لا تمرير أفقي وأهداف لمس 44px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login.html');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
  const sizes = await page.locator('#loginBtn, #username, #password').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().height));
  for (const height of sizes) expect(height).toBeGreaterThanOrEqual(44);
});
