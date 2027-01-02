import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests for Career Studio.
 *
 * These run the real built app (vite preview) in a headless Chromium and drive
 * the actual UI — the privacy-first promise means everything lives in the
 * browser, so e2e is the only way to prove the full create → edit → export
 * journey works. They are deliberately kept out of `npm run build` (which the
 * GitHub Pages deploy runs) so a browser download is never needed just to ship.
 *
 * Run locally:  npm run test:e2e      (first time: npx playwright install chromium)
 */
const PORT = 5280;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'line' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Build once, then serve the production bundle — closest to what users get.
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
