import { expect, test } from "@playwright/test";

// R-373 pinned the two-door console's #book-panel / #book deep links. R-841
// removed the Bookings door entirely, so the legacy hashes (#book,
// #book-panel) from old shared links are aliased onto the brief form: they
// must land on a real, visible form below the sticky header, not on a removed
// panel that computes display:none / 0x0.

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

const LEGACY_HASHES = ["#book", "#book-panel"];

for (const viewport of VIEWPORTS) {
  for (const hash of LEGACY_HASHES) {
    test(`/contact/${hash} lands on the brief form at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(`/contact/?cb=r841-legacy${hash}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);

      const m = await page.evaluate(() => {
        const form = document.getElementById("brief");
        const header =
          document.querySelector("header.site-header") ??
          document.querySelector("header");
        const style = form ? getComputedStyle(form) : null;
        const box = form ? form.getBoundingClientRect() : null;
        return {
          formExists: !!form,
          display: style?.display ?? null,
          box: box
            ? { top: box.top, width: box.width, height: box.height }
            : null,
          headerBottom: header ? header.getBoundingClientRect().bottom : 0,
          innerHeight: window.innerHeight,
          bookings: document.querySelectorAll(
            'a[href*="bookings.cloud.microsoft"]',
          ).length,
          retiredPanel: !!document.getElementById("book-panel"),
          widths: {
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
            inner: window.innerWidth,
          },
        };
      });
      const label = `${viewport.width}x${viewport.height} ${hash}`;

      expect(m.retiredPanel, `${label} booking panel is gone`).toBe(false);
      expect(m.bookings, `${label} zero Bookings links`).toBe(0);
      expect(m.formExists, `${label} brief form exists`).toBe(true);
      expect(m.display, `${label} form display`).not.toBe("none");
      expect(m.box!.width, `${label} form width`).toBeGreaterThan(0);
      expect(m.box!.height, `${label} form height`).toBeGreaterThan(0);
      expect(
        m.box!.top,
        `${label} form top ${Math.round(m.box!.top)} vs header ${Math.round(m.headerBottom)}`,
      ).toBeGreaterThanOrEqual(m.headerBottom - 1);
      expect(
        m.box!.top,
        `${label} form top inside the viewport`,
      ).toBeLessThan(m.innerHeight);
      expect(m.widths, `${label} width equality`).toEqual({
        scroll: viewport.width,
        client: viewport.width,
        inner: viewport.width,
      });
    });
  }
}

test("the brief door and its panel alias are unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const hash of ["#brief", "#brief-panel"]) {
    await page.goto(`/contact/?cb=r841-brief${hash}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const panel = document.getElementById("brief-panel");
      const style = panel ? getComputedStyle(panel) : null;
      const box = panel ? panel.getBoundingClientRect() : null;
      return {
        display: style?.display ?? null,
        height: box ? box.height : 0,
      };
    });
    expect(m.display, `${hash} brief panel display`).not.toBe("none");
    expect(m.height, `${hash} brief panel height`).toBeGreaterThan(0);
  }
});
