import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  use: {
    baseURL: 'http://127.0.0.1:3299',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.CHROMIUM_PATH } } },
    { name: 'firefox', testIgnore: '**/accessibility.spec.ts', use: { browserName: 'firefox' } },
    { name: 'webkit', testIgnore: '**/accessibility.spec.ts', use: { browserName: 'webkit', launchOptions: { executablePath: process.env.WEBKIT_PATH } } },
  ],
  webServer: {
    command: 'npm start',
    env: { PORT: '3299', ENABLE_AUTO_REFRESH: 'false', ENABLE_DAILY_REFRESH: 'false', DB_FILE: 'test-results/empty.json', LISTING_SOURCES: '[]' },
    url: 'http://127.0.0.1:3299/api/health',
    reuseExistingServer: false,
  },
});
