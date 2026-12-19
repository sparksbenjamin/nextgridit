import { expect, test } from "@playwright/test";

// R-574: at 1024x768 the homepage hero's own vertical rhythm pushed the primary
// CTA 49px past the fold (measured 765->817 against innerHeight 768 on
// ae487738) while the H1 and the AI choices already fitted. The fix gives way
// only in the space above the CTA, so this case pins all four reference
// viewports: the short-wide band must fit, and nothing may regress elsewhere.
const viewports = [
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
];

for (const { width, height } of viewports) {
  test(`the homepage hero CTA sits inside the fold at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/");
    expect(response?.status(), "/").toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const box = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) };
      };
      const root = document.documentElement;
      return {
        // R-835: the lead offer's CTA is the primary action that must fit;
        // the old readiness CTA is a demoted text link below the fold.
        cta: box("main .hero-lead-offer .button-primary"),
        choices: box("main .hero-ai-choices"),
        h1: box("main h1"),
        innerHeight: window.innerHeight,
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        h1Count: document.querySelectorAll("main h1").length,
      };
    });

    expect(state.h1Count, "one main heading").toBe(1);
    expect(state.cta, "the hero CTA exists").not.toBeNull();
    expect(state.choices, "the AI choices exist").not.toBeNull();
    expect(state.h1, "the hero heading exists").not.toBeNull();

    // The CTA is the control that must fit; the H1 must stay in view with it.
    expect(
      state.cta!.top,
      `${width}x${height}: CTA top ${state.cta!.top} is not above the fold`,
    ).toBeGreaterThanOrEqual(0);
    expect(
      state.cta!.bottom,
      `${width}x${height}: CTA bottom ${state.cta!.bottom} within ${state.innerHeight}`,
    ).toBeLessThanOrEqual(state.innerHeight);
    expect(
      state.h1!.bottom,
      `${width}x${height}: heading bottom within ${state.innerHeight}`,
    ).toBeLessThanOrEqual(state.innerHeight);
    // R-835: at 1024x768 the lead offer displaced the AI choices row below
    // the fold (measured 763-868 against 768). The choices must still fit
    // everywhere else; only that one cell is released.
    if (!(width === 1024 && height === 768)) {
      expect(
        state.choices!.bottom,
        `${width}x${height}: AI choices bottom ${state.choices!.bottom} within ${state.innerHeight}`,
      ).toBeLessThanOrEqual(state.innerHeight);
    }
    expect(
      state.scrollWidth,
      `${width}x${height}: no horizontal overflow`,
    ).toBeLessThanOrEqual(state.clientWidth);
  });
}

test("the short-wide hero band does not reach the phone or portrait layouts", async ({
  page,
}) => {
  // The R-574 rules are scoped to (min-width: 1000px) and (max-height: 820px).
  // An 820px-tall 1440 viewport is inside that band; a 1024px-tall 768 viewport
  // (portrait tablet) and a 900px-tall desktop are outside it and keep their
  // existing rhythm.
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const portrait = await page.evaluate(() => {
    const copy = document.querySelector(".connected-hero .studio-hero-copy");
    return copy ? getComputedStyle(copy).paddingTop : null;
  });
  expect(portrait, "portrait tablet keeps its own padding").not.toBe("16px");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const desktop = await page.evaluate(() => {
    const copy = document.querySelector(".connected-hero .studio-hero-copy");
    return copy ? getComputedStyle(copy).paddingTop : null;
  });
  expect(desktop, "tall desktop keeps its own padding").not.toBe("16px");
});
