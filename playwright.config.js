import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    locale: 'ar-LY',
    viewport: { width: 1280, height: 800 }
  },
  webServer: {
    command: 'python -m http.server 4173',
    url: 'http://127.0.0.1:4173/login.html',
    reuseExistingServer: true,
    timeout: 20000
  }
});
