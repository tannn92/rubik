import { defineConfig, devices } from '@playwright/test';

const viewport = { width: 402, height: 874 };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'line',
  timeout: 25_000,
  expect: { timeout: 8_000 },
  use: { baseURL: 'http://localhost:5199/rubik/', viewport },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport, hasTouch: true } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport, hasTouch: true } },
  ],
  webServer: {
    command: 'npx vite --port 5199 --strictPort',
    url: 'http://localhost:5199/rubik/',
    reuseExistingServer: true,
  },
});
