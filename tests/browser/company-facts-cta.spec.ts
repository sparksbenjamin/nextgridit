import { expect, test } from "@playwright/test";

test("company facts has a visible contact CTA above the footer", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/company-facts/");

    const contactLinks = page.locator(
      'main a[href="/contact/"], main a[href="/contact/#brief"]',
    );
    const visibleCount = await contactLinks.evaluateAll(
      (links) =>
        links.filter((link) => {
          const rect = link.getBoundingClientRect();
          return rect.width > 1 && rect.height > 1;
        }).length,
    );
    expect(visibleCount).toBeGreaterThanOrEqual(1);

    const geometry = await page.evaluate(() => {
      const cta = document.querySelector(".project-cta");
      const footer = document.querySelector("footer");
      return {
        ctaTop: cta?.getBoundingClientRect().top ?? -1,
        footerTop: footer?.getBoundingClientRect().top ?? -1,
      };
    });
    expect(geometry.ctaTop).toBeGreaterThanOrEqual(0);
    expect(geometry.ctaTop).toBeLessThan(geometry.footerTop);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/company-facts/");
  const send = page
        .getByRole("link", { name: "Send a project brief" })
        .first();
  await expect(send).toBeVisible();
  await send.press("Enter");
  await page.waitForURL(/\/contact\//);
  const response = await page.request.get(
    new URL(page.url()).origin + "/contact/",
  );
  expect(response.status()).toBe(200);
});
