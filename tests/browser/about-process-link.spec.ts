import { expect, test } from "@playwright/test";

// R-376: /about/ carried no in-body link to /process/, so the decision path
// about -> process -> project-fit -> faq -> contact broke at its first step for
// anyone not using the header or footer. Own spec file: site.spec.ts and the
// contact specs belong to other candidates.
test("about links the process page from its body", async ({ page, request }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/about/?cb=r376-process");
    await page.evaluate(() => document.fonts.ready);

    const links = page.locator('main a[href="/process/"]');
    expect(
      await links.count(),
      `about process links at ${viewport.width}px`,
    ).toBe(1);
    const link = links.first();
    await expect(
      link,
      `about process link visible at ${viewport.width}px`,
    ).toBeVisible();
    await expect(link).toHaveText(
      "See how a project runs, from the first conversation to handoff",
    );
  }

  const target = await request.get("/process/", { maxRedirects: 0 });
  expect(target.status(), "/process/ serves 200 in one hop").toBe(200);
});
