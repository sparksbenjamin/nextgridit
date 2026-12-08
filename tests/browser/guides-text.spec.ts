import { expect, test } from "@playwright/test";

const articles = [
  "/guides/why-local-ntp-matters/",
  "/guides/why-local-syslog-matters/",
];

for (const path of articles) {
  test(`${path} does not overflow at root-200% text`, async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      const metrics = await page.evaluate(async () => {
        document.documentElement.style.fontSize = "32px";
        await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
        return {
          bodyFontSize: getComputedStyle(document.body).fontSize,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        };
      });
      expect(metrics.bodyFontSize).toBe("32px");
      expect(metrics.scrollWidth).toBe(metrics.clientWidth);
    }
  });
}

test("guide articles do not overflow at normal text", async ({ page }) => {
  for (const path of articles) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(metrics.scrollWidth).toBe(metrics.clientWidth);
    }
  }
});
