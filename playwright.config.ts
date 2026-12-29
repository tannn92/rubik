import { defineConfig, devices } from '@playwright/test';

const viewport = { width: 402, height: 874 };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'line',
  timeout: process.env.CI ? 60_000 : 25_000,
  retries: process.env.CI ? 1 : 0,
  expect: { timeout: 8_000 },
  use: { baseURL: 'http://localhost:5199/rubik/', viewport },
  projects: [
    { name: 'chromium', testIgnore: 'pwa.spec.ts', use: { ...devices['Desktop Chrome'], viewport, hasTouch: true } },
    { name: 'webkit', testIgnore: 'pwa.spec.ts', use: { ...devices['Desktop Safari'], viewport, hasTouch: true } },
    {
      // Chạy trên bản build thật; cần `npm run build` trước.
      name: 'pwa',
      testMatch: 'pwa.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport, baseURL: 'http://localhost:5198/rubik/' },
    },
  ],
  webServer: [
    { command: 'npx vite --port 5199 --strictPort', url: 'http://localhost:5199/rubik/' },
    { command: 'npx vite preview --port 5198 --strictPort', url: 'http://localhost:5198/rubik/' },
  ],
});
