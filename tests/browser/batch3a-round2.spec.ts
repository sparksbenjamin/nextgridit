import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Batch 3a round 2 (fleet-ops/handoffs/batch3a-round2-fixes-2026-12-31.md):
// the two tests that could not see the round-2 faults, plus the map
// measurements. Shown red on 3bfe160 before the fixes.

const CITY_SLUGS = [
  "seneca-sc",
  "anderson-sc",
  "greenville-sc",
  "clemson-sc",
  "easley-sc",
];

test("light theme is actually light: contrast measured with the theme set and asserted", async ({
  page,
}) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of [
    "/compliance/",
    "/project-fit/",
    "/labs/",
    "/industries/medical-offices/",
    "/service-areas/anderson-sc/",
  ]) {
    for (const theme of ["light", "dark"] as const) {
      await page.goto(`${path}?cb=b3ar2-${theme}`);
      await page.evaluate(() => document.fonts.ready);
      // Set the theme explicitly EVERY pass — the stored choice used to
      // leave every "light" pass running dark after page one.
      await page.evaluate((mode) => {
        localStorage.setItem("theme", mode);
        document.documentElement.dataset.theme = mode;
      }, theme);
      // Assert the ACTIVE theme before measuring anything.
      const active = await page.evaluate(
        () => document.documentElement.dataset.theme ?? "",
      );
      expect(active, `${path}: ${theme} pass runs ${theme}`).toBe(theme);
      // Colours transition; measuring mid-transition reads the old
      // value (the round-1 misses looked exactly like this).
      await page.waitForTimeout(350);
      const bodyBg = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      if (theme === "light") {
        expect(
          bodyBg,
          `${path}: light pass has a light body`,
        ).not.toBe("rgb(6, 18, 15)");
      }
      const failures = await auditContrast(page, "main");
      expect(
        failures,
        `contrast failures on ${path} in ${theme}: ${JSON.stringify(
          failures.slice(0, 6),
        )}`,
      ).toEqual([]);
    }
    // Leave light stored, as a fresh visitor gets.
    await page.evaluate(() => {
      localStorage.setItem("theme", "light");
      document.documentElement.dataset.theme = "light";
    });
  }
});

test("no block over 60 words — p, li and dd", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of [
    "/compliance/",
    "/project-fit/",
    "/labs/",
    "/industries/medical-offices/",
    "/service-areas/anderson-sc/",
    "/service-areas/greenville-sc/",
    "/faq/",
    "/resources/policy-starter-kit/",
  ]) {
    await page.goto(`${path}?cb=b3ar2-words`);
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll("main p, main li, main dd")) {
        const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
        const words = text.split(/\s+/).filter(Boolean).length;
        // Nested list items are counted again by their own pass; only
        // flag leaves (no element children with their own text block).
        if (el.children.length > 0 && el.querySelector("p, li, dd")) continue;
        if (words > 60) out.push(`${el.tagName}(${words}) ${text.slice(0, 40)}`);
      }
      return out;
    });
    expect(over, `${path}: ${JSON.stringify(over.slice(0, 4))}`).toEqual([]);
  }
});

test("the city map card fits the map, caption below it, under 640px", async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const slug of CITY_SLUGS) {
      await page.goto(`/service-areas/${slug}/?cb=b3ar2-map-${width}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const card = document.querySelector("main .self-start, main [class*='rounded-3xl']");
        const svg = document.querySelector("main .self-start svg, main [class*='rounded-3xl'] svg");
        const caption = [
          ...document.querySelectorAll("main .theme-terminal"),
        ].find((el) => el.textContent?.includes("County"));
        if (!card || !svg || !caption) return { missing: true as const };
        const c = card.getBoundingClientRect();
        const s = svg.getBoundingClientRect();
        const t = caption.getBoundingClientRect();
        return {
          missing: false as const,
          cardHeight: Math.round(c.height),
          captionWidth: Math.round(t.width),
          captionBelow: t.top >= s.bottom - 2,
          mapInside: s.left >= c.left && s.right <= c.right && s.top >= c.top && s.bottom <= c.bottom,
        };
      });
      expect(m.missing, `${slug} at ${width}: has a map card`).toBe(false);
      expect(
        m.cardHeight,
        `${slug} at ${width}: card under 640px`,
      ).toBeLessThan(640);
      expect(
        m.captionWidth,
        `${slug} at ${width}: caption at least 200px wide`,
      ).toBeGreaterThanOrEqual(200);
      expect(
        m.captionBelow,
        `${slug} at ${width}: caption fully below the map`,
      ).toBe(true);
      expect(
        m.mapInside,
        `${slug} at ${width}: map fully inside the card`,
      ).toBe(true);
    }
  }
});
