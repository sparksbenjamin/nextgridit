import { expect, test } from "@playwright/test";

// R-319: /local-first/ linked /services/ai-security/ only from the footer, so the
// local-first -> service step did not exist in the page body at either width.
// This lives in its own spec file rather than site.spec.ts so the candidate cannot
// collide with the shared-header/globals.css work in R-317.
test("local-first links AI security and guardrails from its body", async ({
  page,
  request,
}) => {
  const existing = [
    "/services/camera-systems/",
    "/services/network-wifi/",
    "/technologies/",
    "/compliance/",
    "/services/private-ai/",
  ];

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/local-first/?cb=r319-service-link");
    await page.evaluate(() => document.fonts.ready);

    const links = page.locator('main a[href="/services/ai-security/"]');
    expect(
      await links.count(),
      `local-first AI security links at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(1);

    const first = links.first();
    await expect(
      first,
      `local-first AI security link visible at ${viewport.width}px`,
    ).toBeVisible();

    const href = (await first.getAttribute("href")) ?? "";
    expect(href).toBe("/services/ai-security/");
    const response = await request.get(href, { maxRedirects: 0 });
    expect(response.status(), `${href} serves 200 in one hop`).toBe(200);

    // The grid's existing entries must survive the addition.
    for (const path of existing) {
      expect(
        await page.locator(`main a[href="${path}"]`).count(),
        `${path} still linked at ${viewport.width}px`,
      ).toBeGreaterThanOrEqual(1);
    }
  }
});
