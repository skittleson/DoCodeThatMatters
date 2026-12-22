import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:4321',
    channel: 'chrome',
    headless: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
  webServer: {
    command: 'npm run preview -- --port 4321',
    url: 'http://localhost:4321/admin/',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});