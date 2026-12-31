import { expect, test } from "@playwright/test";

test("resources links the guides hub and stays contained", async ({ page }) => {
  // R-338: /resources/ listed the 11 guide articles but had no link to the
  // /guides/ hub that indexes them. The link must be genuinely rendered
  // (visibility/opacity, not geometry alone) and the page must stay contained
  // at every width.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const response = await page.goto("/resources/?cb=r338-guides");
    expect(response?.status(), `/resources/ at ${viewport.width}`).toBe(200);

    const link = page.locator('main a[href="/guides/"]').first();
    await expect(link, `guides link at ${viewport.width}`).toHaveCount(1);
    const style = await link.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        visibility: computed.visibility,
        opacity: computed.opacity,
        label: element.textContent?.trim() ?? "",
      };
    });
    expect(style.visibility, "computed visibility").toBe("visible");
    expect(style.opacity, "computed opacity").toBe("1");
    expect(style.label).toBe("Browse all guides");

    // Batch 3b: the guide articles are indexed on the /guides/ hub
    // (11 cards there, pinned by card-list-semantics); /resources/
    // keeps the kit panel, the guides link, the fix list and the
    // technology reference — no duplicated card grid.
    const cards = await page.locator("main .resource-card").count();
    const kits = await page.locator('main a[href="/resources/policy-starter-kit/"]').count();
    expect(cards, "no duplicated guide grid").toBe(0);
    expect(kits, "kit panel").toBeGreaterThanOrEqual(1);
    expect(await page.locator('main a[href="/fix-list/"]').count(), "fix list link").toBeGreaterThanOrEqual(1);
    expect(await page.locator('main a[href="/technologies/"]').count(), "technology reference").toBeGreaterThanOrEqual(1);

    const targets = await link.evaluate((element) => {
      const anchor = element as HTMLAnchorElement;
      return { href: anchor.getAttribute("href"), resolved: anchor.href };
    });
    expect(targets.href).toBe("/guides/");
    const hub = await page.request.get("/guides/?cb=r338-hub");
    expect(hub.status(), "guides hub one hop").toBe(200);
    await page.goto("/guides/?cb=r338-hub");
    const headings = await page.evaluate(() =>
      [...document.querySelectorAll("main h1")].map((h) => h.textContent?.trim() ?? ""),
    );
    expect(headings.filter(Boolean), "one non-empty H1").toHaveLength(1);
  }

  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto("/resources/?cb=r338-reflow");
    const box = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth,
    }));
    expect(box, `containment at ${width}`).toEqual({
      scrollWidth: width,
      clientWidth: width,
      innerWidth: width,
    });
  }
});
