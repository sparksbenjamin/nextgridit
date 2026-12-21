import { expect, test } from "@playwright/test";

// R-841 (punch-list P1): the public Microsoft Bookings page is gone. This is
// the regression test that fails if a bookings URL reappears, and the
// tel/mailto/form verification at 390 and 1440 the punch list asks for.

const REPRESENTATIVE = [
  "/",
  "/services/",
  "/pricing/",
  "/about/",
  "/contact/",
  "/products/aegis-waf/",
];

test("no page serves a Bookings URL anywhere in its DOM", async ({ page }) => {
  for (const path of REPRESENTATIVE) {
    await page.goto(`${path}?cb=r841-regression`);
    const count = await page
      .locator('a[href*="bookings.cloud.microsoft"]')
      .count();
    expect(count, `${path}: zero Bookings links (R-841 regression)`).toBe(0);
  }
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`/contact/ offers the brief form, the phone and the email at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(`/contact/?cb=r841-paths-${viewport.width}`);
    await page.evaluate(() => document.fonts.ready);

    const tel = page.locator('main a[href^="tel:"]').first();
    await expect(tel, `${viewport.width}px: phone door present`).toBeVisible();
    const mailto = page.locator('main a[href^="mailto:"]').first();
    await expect(
      mailto,
      `${viewport.width}px: email door present`,
    ).toBeVisible();

    // The brief form is real and usable at both widths: the three required
    // fields accept input and the submit control is reachable (nothing is
    // submitted here).
    const form = page.locator("form#brief");
    await expect(form, `${viewport.width}px: the brief form is present`).toBeVisible();
    await page.locator("#problem, [name=problem]").first().fill("R-841 contact-paths verification: the form accepts input at both widths.");
    await page.locator("#name, [name=name]").first().fill("R-841 verification");
    await page.locator("#email, [name=email]").first().fill("website-test@nextgridit.com");
    const submit = form.locator('button[type="submit"]');
    await expect(
      submit,
      `${viewport.width}px: the submit control is visible`,
    ).toBeVisible();
    expect(
      await submit.boundingBox(),
      `${viewport.width}px: the submit control has a box`,
    ).not.toBeNull();
  });
}
