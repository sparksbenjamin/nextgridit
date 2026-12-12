import { expect, test } from "@playwright/test";

// R-403: /resources/policy-starter-kit/ carried intended-use language ("Have
// leadership, legal, or compliance review it before treating it as a final
// policy") but no explicit not-legal-advice limitation. Own spec file so it
// cannot collide with site.spec.ts, which carries the shared header work.
test("the policy starter kit states it is not legal advice", async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/resources/policy-starter-kit/?cb=r403-legal");
    await page.evaluate(() => document.fonts.ready);

    const mainText = await page.evaluate(
      () =>
        (document.querySelector("main") as HTMLElement | null)?.innerText ?? "",
    );

    expect(
      mainText,
      `not-legal-advice limit at ${viewport.width}px`,
    ).toMatch(/not legal advice/i);
    // The existing intended-use guidance stays beside it.
    expect(mainText).toMatch(/starting point/i);
  }
});
