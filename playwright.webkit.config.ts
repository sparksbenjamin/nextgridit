import { defineConfig, devices } from "@playwright/test";

// R-744: WebKit acceptance for the scrollable code regions, kept OUT of the default
// suite on purpose — the main config runs ~305 Chromium cases inside the gate's
// budget, and WebKit on this build host is slow and needs its own binary.
//
// Run it with the site already serving (SITE_TEST_URL) or let the webServer start:
//
//   WEBKIT_EXECUTABLE=/path/to/MiniBrowser \
//     npx playwright test --config=playwright.webkit.config.ts
//
// or against a preview you already have:
//
//   SITE_TEST_URL=http://127.0.0.1:PORT \
//   WEBKIT_EXECUTABLE=/path/to/MiniBrowser \
//     npx playwright test --config=playwright.webkit.config.ts
//
// The spec itself is shared with Chromium: tests/browser/scroll-region-focusable.spec.ts
// — axe 0 `scrollable-region-focusable` nodes, Tab reaches the code block, the ring is
// painted at >= 3px, ArrowRight moves scrollLeft.
export default defineConfig({
  testDir: "tests/browser",
  testMatch: /scroll-region-focusable\.spec\.ts/,
  timeout: 180_000,
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? "list" : [["line"]],
  use: {
    baseURL: process.env.SITE_TEST_URL ?? "http://localhost:8790",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        launchOptions: process.env.WEBKIT_EXECUTABLE
          ? { executablePath: process.env.WEBKIT_EXECUTABLE }
          : {},
      },
    },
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
