import { defineConfig, devices } from "@playwright/test";

// R-798: list semantics are graded in Chromium and Firefox, kept out of the default
// suite so the gate's ~335 Chromium cases keep their budget. WebKit is unavailable on
// this host (R-751/R-741 both recorded the missing GTK 4 / GStreamer / ICU 76 stack).
//
//   SITE_TEST_URL=http://127.0.0.1:PORT npx playwright test --config=playwright.semantics.config.ts
//
// or let the config start the preview itself.
export default defineConfig({
  testDir: "tests/browser",
  testMatch: /card-list-semantics\.spec\.ts/,
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["line"]],
  use: {
    baseURL: process.env.SITE_TEST_URL ?? "http://localhost:8790",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], browserName: "chromium" } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], browserName: "firefox" } },
  ],
  webServer: process.env.SITE_TEST_URL
    ? undefined
    : {
        command:
          "npx wrangler dev --local --ip 127.0.0.1 --host localhost --port 8790",
        url: "http://localhost:8790",
        reuseExistingServer: false,
        timeout: 60000,
      },
});
