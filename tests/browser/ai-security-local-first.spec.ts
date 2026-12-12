import { expect, test } from "@playwright/test";

// R-351: /services/ai-security/ carried no in-body link to /local-first/ — the
// only route was the sitewide footer, so a reader who finished the hosted /
// local / hybrid paragraph had no next step into the page that explains the
// design bias behind it. Its own spec file: site.spec.ts belongs to other
// candidates.
test("ai-security links local-first and hybrid systems from its body", async ({
  page,
  request,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/services/ai-security/?cb=r351-local-first");
    await page.evaluate(() => document.fonts.ready);

    const links = page.locator('main a[href="/local-first/"]');
    expect(
      await links.count(),
      `ai-security local-first links at ${viewport.width}px`,
    ).toBe(1);

    const link = links.first();
    await expect(
      link,
      `ai-security local-first link visible at ${viewport.width}px`,
    ).toBeVisible();
    const paint = await link.evaluate((node) => {
      const style = getComputedStyle(node);
      return { visibility: style.visibility, opacity: style.opacity };
    });
    expect(paint.visibility, `visibility at ${viewport.width}px`).toBe(
      "visible",
    );
    expect(paint.opacity, `opacity at ${viewport.width}px`).toBe("1");
    await expect(link).toHaveText("local-first and hybrid systems");

    const state = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      state.scrollWidth,
      `no horizontal overflow at ${viewport.width}px`,
    ).toBeLessThanOrEqual(state.innerWidth);
  }

  // One hop, and the destination is its own page with its own H1.
  const target = await request.get("/local-first/", { maxRedirects: 0 });
  expect(target.status(), "/local-first/ serves 200 in one hop").toBe(200);

  await page.goto("/local-first/?cb=r351-back");
  await expect(
    page.locator('main a[href="/services/ai-security/"]'),
    "local-first still links back to ai-security in body",
  ).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
  expect((await page.locator("h1").textContent())?.trim().length ?? 0).toBeGreaterThan(0);
});
