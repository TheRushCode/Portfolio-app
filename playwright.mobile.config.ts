import { defineConfig, devices } from '@playwright/test';
import webConfig from './playwright.config';

export default defineConfig({
  ...webConfig,
  testDir: './tests/mobile',
  use: { ...webConfig.use, baseURL: 'http://localhost:5190' },
  projects: [{ name: 'mobile-browser', use: { ...devices['Pixel 7'] } }],
  webServer: [
    {
      command: 'npx tsx tests/support/server.ts',
      url: 'http://127.0.0.1:5101/api/v1/health',
      env: { PORTFOLIO_E2E_PORT: '5101', PORTFOLIO_E2E_SITE_URL: 'http://localhost:5190' },
      timeout: 180000,
    },
    {
      command:
        'npm run dev -w frontend -- --mode mobile --host localhost --port 5190 --bypass-lock',
      url: 'http://localhost:5190',
      env: { API_PROXY_TARGET: 'http://127.0.0.1:5101', VITE_TEST_RUN: 'true' },
    },
  ],
});
