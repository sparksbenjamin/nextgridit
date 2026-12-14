import { expect, test } from "@playwright/test";

// R-604: activating .menu-trigger with Enter or Space sets aria-expanded and
// shows the drawer, but focus used to stay on the trigger (document.activeElement
// was still .menu-trigger, closest('#mobile-navigation') null) — the panel was
// only reachable by pressing Tab again. Opening now moves focus into the drawer;
// Escape still closes, clears aria-expanded and returns focus to the trigger, and
// Tab stays inside the header while the drawer is open.
const SIX = [
  "/",
  "/about/",
  "/services/",
  "/products/",
  "/resources/",
  "/contact/#brief",
];

test("opening the drawer puts focus inside #mobile-navigation", async ({
  page,
}) => {
  test.slow();

  for (const [width, height, key] of [
    [768, 1024, "Enter"],
    [768, 1024, " "],
    [390, 844, "Enter"],
  ] as const) {
    const label = `${width}px ${key === " " ? "Space" : key}`;
    await page.setViewportSize({ width, height });
    const response = await page.goto("/technologies/");
    expect(response?.status(), "/technologies/").toBe(200);

    const trigger = page.locator("header.site-header .menu-trigger");
    const nav = page.locator("#mobile-navigation");
    await expect(trigger, `${label} trigger visible`).toBeVisible();
    await trigger.focus();
    await page.keyboard.press(key);
    await expect(trigger, `${label} opens`).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    // The row's acceptance, verbatim, immediately after opening.
    const insideDrawer = await page.evaluate(
      () => !!document.activeElement?.closest("#mobile-navigation"),
    );
    expect(
      insideDrawer,
      `${label}: focus lands inside #mobile-navigation on open`,
    ).toBe(true);

    // The drawer is still complete: six primary targets, all 200.
    await expect(nav, `${label} drawer not inert`).not.toHaveAttribute(
      "inert",
      "",
    );
    for (const href of SIX) {
      await expect(
        page.locator(`#mobile-navigation a[href="${href}"]`).first(),
        `${label}: ${href} present`,
      ).toHaveCount(1);
      const target = await page.request.get(href);
      expect(target.status(), `${label}: ${href} answers 200`).toBe(200);
    }

    // Tab stays inside the header while the drawer is open (the focus trap).
    for (let stop = 0; stop < 4; stop += 1) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => ({
        inHeader: !!document.activeElement?.closest("header.site-header"),
        inMain: !!document.activeElement?.closest("main"),
      }));
      expect(where.inMain, `${label}: tab stop ${stop + 1} stays out of main`).toBe(
        false,
      );
      expect(
        where.inHeader,
        `${label}: tab stop ${stop + 1} stays in the header`,
      ).toBe(true);
    }

    // Escape keeps its contract.
    await page.keyboard.press("Escape");
    await expect(trigger, `${label} closes`).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(nav, `${label} drawer hidden`).toBeHidden();
    const focusBack = await page.evaluate(
      () => document.activeElement?.classList.contains("menu-trigger") ?? false,
    );
    expect(focusBack, `${label}: Escape returns focus to the trigger`).toBe(
      true,
    );
  }
});
