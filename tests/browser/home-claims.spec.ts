import { expect, test } from "@playwright/test";

test("home hero leads with the Cyber Insurance Readiness offer", async ({ page }) => {
  await page.goto("/");

  const hero = page.locator("section.connected-hero");
  const offer = hero.locator(".hero-lead-offer");

  // R-835/R-837: the lead offer sits under the H1 with its price, its claims
  // boundary, and the package query; the AI offering is the secondary link.
  await expect(offer).toContainText("Fixed-price review");
  await expect(offer).toContainText("MFA, EDR, tested backups");
  await expect(offer).toContainText("$1,500 fixed");
  await expect(offer).toContainText("No promised coverage or premium outcome");
  const cta = offer.getByRole("link", {
    name: "Bring your renewal questionnaire",
  });
  await expect(cta).toHaveAttribute(
    "href",
    "/contact/?package=Cyber%20Insurance%20Readiness%20Review#brief",
  );
  const secondary = offer.getByRole("link", {
    name: "AI implementation — hosted and local",
  });
  await expect(secondary).toHaveAttribute("href", "/services/private-ai/");

  // R-837: no provider names remain in the hero, so the naming disclaimer
  // moved off the homepage with the tiles it governed (it still ships on the
  // services and local-first pages, which services-provider-caveat.spec and
  // local-first-claims.spec pin).
  await expect(hero).toContainText("Ben leads every engagement");
});

test("home hero fits the first viewport and the mobile menu still works", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const metrics = await page.evaluate(() => {
      const bottom = (selector: string) =>
        document.querySelector(selector)?.getBoundingClientRect().bottom ??
        Number.POSITIVE_INFINITY;
      return {
        innerHeight: window.innerHeight,
        h1: bottom("section.connected-hero h1"),
        // R-837: the AI choices row moved off the homepage; the lead offer
        // block carries [data-hero-cta].
        cta: bottom("section.connected-hero [data-hero-cta]"),
      };
    });
    expect(metrics.h1).toBeLessThanOrEqual(metrics.innerHeight);
    expect(metrics.cta).toBeLessThanOrEqual(metrics.innerHeight);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

  const openButton = page.getByRole("button", {
    name: "Open navigation menu",
  });
  const closeButton = page.getByRole("button", {
    name: "Close navigation menu",
  });

  await openButton.focus();
  await openButton.press("Enter");
  await expect(closeButton).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(openButton).toHaveAttribute("aria-expanded", "false");

  await openButton.focus();
  await openButton.press("Space");
  await expect(closeButton).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(openButton).toHaveAttribute("aria-expanded", "false");
});
