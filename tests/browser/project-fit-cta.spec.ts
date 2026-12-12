import { expect, test } from "@playwright/test";

// R-340 follow-up: /project-fit/ was the only decision-path page with no next
// action in main — no ProjectCTA, no /contact/#brief link, no booking entry —
// while /process/, /faq/ and /about/ all close with the shared component. This
// lives in its own spec file so it cannot collide with site.spec.ts.
test("project-fit closes with the shared brief and booking next step", async ({
  page,
  request,
}) => {
  const target = await request.get("/contact/", { maxRedirects: 0 });
  expect(target.status(), "/contact/ serves 200 in one hop").toBe(200);

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/project-fit/?cb=r340-cta");
    await page.evaluate(() => document.fonts.ready);

    const brief = page.locator('main a[href="/contact/#brief"]');
    expect(
      await brief.count(),
      `project-fit #brief links at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(1);

    const first = brief.first();
    await expect(
      first,
      `project-fit #brief link visible at ${viewport.width}px`,
    ).toBeVisible();
    const paint = await first.evaluate((node) => {
      const style = getComputedStyle(node);
      return { visibility: style.visibility, opacity: style.opacity };
    });
    expect(paint.visibility, `#brief visibility at ${viewport.width}px`).toBe(
      "visible",
    );
    expect(paint.opacity, `#brief opacity at ${viewport.width}px`).toBe("1");

    const booking = page
      .locator("main")
      .getByRole("link", { name: "Book a consultation" });
    expect(
      await booking.count(),
      `booking entry in main at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(1);
    await expect(
      booking.first(),
      `booking entry visible at ${viewport.width}px`,
    ).toBeVisible();

    await first.click();
    await page.waitForURL("**/contact/#brief", { timeout: 10000 });
    await page.waitForTimeout(400);
    const clearance = await page.evaluate(() => {
      const header = document.querySelector(".site-header");
      const panel = document.getElementById("brief");
      if (!header || !panel) return null;
      return panel.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
    });
    expect(clearance, "#brief panel present").not.toBeNull();
    expect(
      clearance!,
      `#brief clears the sticky header at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(8);
  }
});

test("project-fit holds its width with 200% root text", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/project-fit/?cb=r340-reflow");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth,
    }));
    expect(state.scrollWidth, `scrollWidth at ${width}px`).toBe(
      state.clientWidth,
    );
    expect(state.clientWidth, `clientWidth at ${width}px`).toBe(
      state.innerWidth,
    );
  }
});
