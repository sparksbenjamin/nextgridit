import { expect, test } from "@playwright/test";

// R-601: on /products/aegis-dns/ the in-body "#quick-start" control used to rely
// on a native smooth-scroll fragment navigation. Over ~3,900 px that animation
// parks part-way on the first activation (measured scrollY 1566 against a
// required 3857) whenever the page reflows above the target while it runs, and
// only a second activation lands. The control now resolves the target itself
// with the stylesheet's own scroll-margin-top and jumps instantly, so the first
// activation must land inside the header clearance band on every fresh load.
test.describe("/products/aegis-dns/ quick start anchor", () => {
  for (let run = 1; run <= 3; run += 1) {
    test(`first activation lands under the header (fresh load ${run})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const response = await page.goto(`/products/aegis-dns/?cb=r601-${run}`);
      expect(response?.status(), "/products/aegis-dns/").toBe(200);

      const before = await page.evaluate(() => ({
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        offsetTop: Math.round(
          (document.getElementById("quick-start")?.getBoundingClientRect()
            .top ?? 0) + window.scrollY,
        ),
        headerBottom: Math.round(
          document.querySelector("header.site-header")?.getBoundingClientRect()
            .bottom ?? -1,
        ),
      }));
      expect(before.scrollY, "a fresh load starts at the top").toBe(0);

      const control = page.locator('main a[href="#quick-start"]');
      await expect(control, "one in-body quick start control").toHaveCount(1);
      await control.click();

      // One activation only: no second click anywhere below.
      await page.waitForTimeout(1500);
      const after = await page.evaluate(() => ({
        scrollY: Math.round(window.scrollY),
        top: Math.round(
          document.getElementById("quick-start")?.getBoundingClientRect().top ??
            -1,
        ),
        scrollHeight: document.documentElement.scrollHeight,
        offsetTop: Math.round(
          (document.getElementById("quick-start")?.getBoundingClientRect()
            .top ?? 0) + window.scrollY,
        ),
        headerBottom: Math.round(
          document.querySelector("header.site-header")?.getBoundingClientRect()
            .bottom ?? -1,
        ),
        hash: window.location.hash,
      }));

      expect(
        after.top,
        `#quick-start top ${after.top} sits under the header (${before.headerBottom}) after one activation`,
      ).toBeGreaterThanOrEqual(before.headerBottom);
      expect(
        after.top,
        `#quick-start top ${after.top} is at or above the 225 px clearance`,
      ).toBeLessThanOrEqual(225);
      // The landing is a scroll, not a layout change.
      expect(after.scrollHeight, "document height unchanged").toBe(
        before.scrollHeight,
      );
      expect(after.offsetTop, "#quick-start offset unchanged").toBe(
        before.offsetTop,
      );
      expect(after.hash, "the hash reflects the target").toBe("#quick-start");
    });
  }
});
