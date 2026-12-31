import { defineConfig, devices } from '@playwright/test';

const chromePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3100',
    locale: 'ar-EG',
    launchOptions: { executablePath: chromePath },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], locale: 'ar-EG', launchOptions: { executablePath: chromePath } },
    },
  ],
  webServer: {
    // Dev by default so a failure shows the real error page; PW_SERVER=prod runs
    // the same suite against `next start`, which is much faster on a cold route
    // because nothing is compiled on first visit.
    command: process.env.PW_SERVER === 'prod' ? 'npm start' : 'npm run dev',
    url: 'http://localhost:3100/ar',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
