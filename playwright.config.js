import { defineConfig, devices } from '@playwright/test';

const CLIENT_URL = 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results/',
  // One long user journey against a real database: no parallelism, no retries.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: CLIENT_URL,
    viewport: { width: 1280, height: 800 },
    video: { mode: 'on', size: { width: 1280, height: 800 } },
    screenshot: 'off',
    launchOptions: { slowMo: 400 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: 'npm run dev',
    // /api/health through the Vite proxy only answers 200 once BOTH the client and the API are up.
    url: `${CLIENT_URL}/api/health`,
    reuseExistingServer: true,
    timeout: 120_000,
    // Piped (not ignored) so the API's own log is visible if a run fails.
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
