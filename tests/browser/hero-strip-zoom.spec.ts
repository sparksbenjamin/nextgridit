import { expect, test } from "@playwright/test";

// R-395: on `/` at 320x568 with 200% root text the hero service strip was a
// 240 px track holding ~298 px links, clipped by the hero's overflow-x: clip
// with no scroll ancestor. Phone widths now let the strip span the viewport so
// every link fits and stays hit-testable at its right edge. 390x844 at 200%
// must keep passing.

test.describe("R-395 hero strip at 200% text", () => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
  ]) {
    test(`${viewport.width}x${viewport.height}: every strip link fits and is hit-testable`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/?cb=r395-strip");
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "32px";
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);

      const links = page.locator("div.connected-service-strip a");
      const count = await links.count();
      expect(count, "the strip keeps its three links").toBe(3);

      for (let i = 0; i < count; i += 1) {
        const link = links.nth(i);
        await link.scrollIntoViewIfNeeded();
        const box = await link.boundingBox();
        expect(box, `link ${i} measured`).not.toBeNull();
        expect(
          box!.x + box!.width,
          `link ${i} right edge ${Math.round(box!.x + box!.width)} vs ${viewport.width}`,
        ).toBeLessThanOrEqual(viewport.width);

        const hit = await page.evaluate(
          ([x, y]) => {
            const el = document.elementFromPoint(x, y);
            const anchors = [
              ...document.querySelectorAll("div.connected-service-strip a"),
            ];
            const owner = anchors.find((a) => el && a.contains(el));
            return { hit: el ? el.tagName : null, ownedByStrip: !!owner };
          },
          [viewport.width - 1, box!.y + box!.height / 2] as [number, number],
        );
        expect(
          hit.ownedByStrip,
          `link ${i}: elementFromPoint(${viewport.width - 1}, centre) resolves inside the strip (hit ${hit.hit})`,
        ).toBe(true);
      }

      const widthsNow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      }));
      expect(widthsNow, `${viewport.width}px width equality`).toEqual({
        scroll: viewport.width,
        client: viewport.width,
        inner: viewport.width,
      });
    });
  }
});
