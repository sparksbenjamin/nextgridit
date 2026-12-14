import { expect, test } from "@playwright/test";

// R-627: ten local detail pages carried under 400 words of body copy — thin for
// a visitor deciding whether this is the right provider and thin for search.
// Each now carries at least 420 words of `main` text at the phone width, written
// from facts the site already publishes (service scope, engagement process,
// industry framing and the existing disclaimers).
const MIN_WORDS = 420;

const pages = [
  "/service-areas/anderson-sc/",
  "/service-areas/clemson-sc/",
  "/service-areas/easley-sc/",
  "/service-areas/seneca-sc/",
  "/industries/campgrounds/",
  "/industries/manufacturing-defense/",
  "/industries/medical-offices/",
  "/industries/multi-site-properties/",
  "/industries/municipalities/",
  "/industries/small-business/",
];

test("every local detail page carries at least 420 words of body copy at 390x844", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });

  const short: string[] = [];
  for (const path of pages) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const main = document.querySelector("main");
      const text = (main?.innerText ?? "").trim();
      return {
        words: text.split(/\s+/).filter(Boolean).length,
        h1: main?.querySelectorAll("h1").length ?? 0,
      };
    });

    expect(state.h1, `${path}: one main heading`).toBe(1);
    if (state.words < MIN_WORDS) short.push(`${path} (${state.words})`);
  }

  expect(short, `pages under ${MIN_WORDS} words at 390x844`).toEqual([]);
});

test("the local detail pages keep one primary action and the brief link", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });

  for (const path of pages) {
    await page.goto(path);
    const state = await page.evaluate(() => {
      const main = document.querySelector("main");
      return {
        brief: main?.querySelectorAll('a[href="/contact/#brief"]').length ?? 0,
        primary: main?.querySelectorAll(".button-primary").length ?? 0,
      };
    });
    expect(state.brief, `${path}: keeps the /contact/#brief link`).toBeGreaterThanOrEqual(1);
    expect(state.primary, `${path}: keeps a primary action`).toBeGreaterThanOrEqual(1);
  }
});
