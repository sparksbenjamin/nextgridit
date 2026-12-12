import { expect, test } from "@playwright/test";

// R-393: between the drawer handoff (~1319 px, media) and the container width
// where the CTA returns (<89em → shown), the header rendered neither
// `a.header-cta` nor `.menu-trigger`, so a 1320–1438 px window (a 1366 laptop)
// had no contact control at all. The 1280/1319 drawer and the 1439/1440 CTA
// states must be unchanged.
//

const CONTACT_SELECTOR =
  'header a[href="/contact/#brief"], header a[href="/contact/"], header .menu-trigger';

const visibleControls = (page: import("@playwright/test").Page) =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return (
          r.width > 2 &&
          r.height > 2 &&
          s.display !== "none" &&
          s.visibility !== "hidden"
        );
      })
      .map((el) => ({
        tag: el.tagName + "." + String(el.className),
        right: el.getBoundingClientRect().right,
      }));
  }, CONTACT_SELECTOR);

test.describe("R-393 header contact seam", () => {
  const widths = [1280, 1319, 1320, 1366, 1439, 1440];

  for (const width of widths) {
    test(`at ${width}px the header always renders one visible contact control`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-seam");
      await page.evaluate(() => document.fonts.ready);

      const controls = await visibleControls(page);
      const label = `${width}px controls: ${JSON.stringify(controls.map((c) => c.tag))}`;
      expect(controls.length, label).toBeGreaterThanOrEqual(1);
      for (const control of controls) {
        expect(control.right, `${label} right edge ${control.right}`).toBeLessThan(
          width,
        );
      }

      const widthsNow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      }));
      expect(widthsNow, `${width}px width equality`).toEqual({
        scroll: width,
        client: width,
        inner: width,
      });
    });
  }

  test("in the seam the drawer trigger opens a panel with the contact entry", async ({
    page,
  }) => {
    for (const width of [1320, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-panel");
      await page.evaluate(() => document.fonts.ready);
      await page.locator("header .menu-trigger").click();
      await page.waitForTimeout(250);
      const panel = await page.evaluate(() => {
        const nav = document.getElementById("mobile-navigation")!;
        const box = nav.getBoundingClientRect();
        return {
          open: nav.getAttribute("data-open"),
          height: box.height,
          contactLinks: nav.querySelectorAll(
            'a[href="/contact/#brief"], a[href="/contact/"]',
          ).length,
        };
      });
      expect(panel.open, `${width}px drawer opens`).toBe("true");
      expect(panel.height, `${width}px drawer has height`).toBeGreaterThan(100);
      expect(panel.contactLinks, `${width}px drawer carries a contact entry`)
        .toBeGreaterThanOrEqual(1);
    }
  });

  test("the 1280/1319 drawer and 1439/1440 CTA states are unchanged", async ({
    page,
  }) => {
    for (const width of [1280, 1319]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-drawer");
      await page.evaluate(() => document.fonts.ready);
      const trigger = await page
        .locator("header .menu-trigger")
        .evaluate((el) => getComputedStyle(el).display);
      expect(trigger, `${width}px keeps the drawer trigger`).not.toBe("none");
    }
    for (const width of [1439, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-cta");
      await page.evaluate(() => document.fonts.ready);
      const cta = await page
        .locator("header a.header-cta")
        .evaluate((el) => getComputedStyle(el).display);
      expect(cta, `${width}px keeps the header CTA`).not.toBe("none");
    }
  });
});
