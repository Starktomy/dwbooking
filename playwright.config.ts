// Playwright config. E2E tests live in tests/e2e/.
// Run: npx playwright install --with-deps chromium && npx playwright test
// Browsers are NOT installed by default — install them when you actually want to run E2E.

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
