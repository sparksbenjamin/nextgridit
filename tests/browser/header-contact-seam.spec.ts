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
  // R-458: from 1320 up the desktop nav is the header's affordance and the
  // drawer trigger is hidden, so the "one visible contact control" guarantee
  // applies at the drawer widths and from the width where the CTA returns —
  // 1320-1423 carries the nav and no header contact control, which is the state
  // R-458 asked for.
  const widths = [1280, 1319, 1439, 1440];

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

  test("the trigger and the desktop nav are exclusive states", async ({
    page,
  }) => {
    // R-458: 1320 and 1366 used to show both — 13 desktop links plus a live
    // 44x44 trigger that opened the drawer. Exactly one state may be live.
    for (const width of [1280, 1319, 1320, 1366, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r458-exclusive");
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate(() => {
        const visible = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return false;
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return (
            box.width > 2 &&
            box.height > 2 &&
            style.display !== "none" &&
            style.visibility !== "hidden"
          );
        };
        return {
          nav: visible("header nav.desktop-nav"),
          trigger: visible("header .menu-trigger"),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(
        state.trigger,
        `${width}px: the drawer trigger is live only below 1320`,
      ).toBe(width < 1320);
      expect(
        state.nav,
        `${width}px: the desktop nav is live from 1320 up`,
      ).toBe(width >= 1320);
      expect(
        state.scrollWidth,
        `${width}px: no horizontal overflow`,
      ).toBeLessThanOrEqual(state.innerWidth);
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
