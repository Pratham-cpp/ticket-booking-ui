import { defineConfig } from "@playwright/test";

// Runs against a site that is already up: the local one, or the live one with E2E_URL.
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  // The free staging server sleeps, and can need a minute or more to wake up.
  timeout: 240_000,
  expect: { timeout: 120_000 },
  reporter: "list",
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:3000",
    // Set to "chrome" to use the Chrome on this computer instead of downloading one.
    channel: process.env.E2E_CHANNEL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
