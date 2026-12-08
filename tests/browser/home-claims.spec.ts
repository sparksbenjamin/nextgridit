import { expect, test } from "@playwright/test";

test("home hero carries the non-partnership notice", async ({ page }) => {
  await page.goto("/");

  const hero = page.locator("section.connected-hero");
  await expect(
    hero.getByText(/does not imply a partnership or endorsement/i),
  ).toHaveCount(1);
  await expect(hero).toContainText("Claude, OpenAI, Grok");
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
        choices: bottom(".hero-ai-choices"),
        cta: bottom("section.connected-hero [data-hero-cta]"),
      };
    });
    expect(metrics.h1).toBeLessThanOrEqual(metrics.innerHeight);
    expect(metrics.choices).toBeLessThanOrEqual(metrics.innerHeight);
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
