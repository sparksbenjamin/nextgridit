import { defineConfig, devices } from "@playwright/test";

// R-751: the Back/Forward acceptance is written to run in both engines, and the
// WebKit project below is real — `PLAYWRIGHT_WEBKIT=1 npx playwright test` runs every
// cell in WebKit. It is off by default because the gate/build image cannot launch
// WebKit: `npx playwright install webkit` fails its host-requirements check on
//   libgtk-4.so.1, libgstreamer-1.0.so.0, libgraphene-1.0.so.0,
//   libicu*.so.76, libxslt.so.1, libevent-2.1.so.7, libopus.so.0,
//   libgstallocators-1.0.so.0, libx264.so
// and the binary that IS present (webkit-2388) aborts at launch with the same
// message. Declaring the project unconditionally would make the whole suite
// unrunnable here, so this run is Chromium-only and says so on every run rather
// than quietly shrinking the matrix.
const webkitRequested = process.env.PLAYWRIGHT_WEBKIT === "1";

if (!webkitRequested) {
  console.warn(
    "[playwright] WebKit project off (PLAYWRIGHT_WEBKIT=1 to enable). This host lacks the " +
      "GTK 4 / GStreamer / ICU 76 libraries WebKit needs, so Back/Forward cells run in " +
      "Chromium only for this run — see playwright.config.ts.",
  );
}

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 2,
  timeout: 45000,
  reporter: "list",
  use: {
    baseURL: process.env.SITE_TEST_URL ?? "http://localhost:8790",
    launchOptions: {
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
        : {}),
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], browserName: "chromium" },
    },
    ...(webkitRequested
      ? [
          {
            name: "webkit",
            // Scoped deliberately: the WebKit project exists to cover the
            // Back/Forward acceptance, not to double the whole suite inside the
            // gate's 1200 s budget. Any spec that gains a WebKit cell joins this.
            testMatch: /(fragment-back-restore|multihop-back-restore)\.spec\.ts/,
            use: {
              ...devices["Desktop Safari"],
              launchOptions: process.env.WEBKIT_EXECUTABLE
                ? { executablePath: process.env.WEBKIT_EXECUTABLE }
                : {},
            },
          },
        ]
      : []),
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
