import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Batch 3a round 1 (fleet-ops/handoffs/batch3a-round1-fixes-2026-12-31.md):
// measure what is drawn. Shown red on 3f29409 before the fixes.
//
// - Every page in 3a has one .style-band, left 0 and as wide as the
//   window at 1440 and 390.
// - At least 32px below the band, 48px before service rows on city
//   pages, 64px before the closing band.
// - No paragraph over 60 words on these pages, Anderson and Greenville
//   included.
// - No monospace font in main on these pages, except the band eyebrow,
//   the "At a glance" label, and real code.
// - Every price on the live Anderson and Greenville pages is still on
//   the new ones.

const PAGES = [
  "/industries/",
  "/industries/medical-offices/",
  "/industries/manufacturing-defense/",
  "/industries/municipalities/",
  "/service-areas/",
  "/service-areas/seneca-sc/",
  "/service-areas/anderson-sc/",
  "/service-areas/greenville-sc/",
  "/compliance/",
  "/process/",
  "/faq/",
  "/local-first/",
  "/resources/policy-starter-kit/",
  "/project-fit/",
  "/company-facts/",
];

const CITY_PAGES = ["/service-areas/seneca-sc/", "/service-areas/anderson-sc/"];

test("every 3a page has one full-width band", async ({ page }) => {
  for (const width of [1440, 390] as const) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(`${path}?cb=b3ar1-band-${width}`);
      await page.evaluate(() => document.fonts.ready);
      const state = await page.evaluate(() => {
        const bands = [...document.querySelectorAll("main .style-band")];
        if (bands.length !== 1) return { count: bands.length };
        const band = bands[0];
        const r = band.getBoundingClientRect();
        // The next visible CONTENT below the band — a container's box
        // top sits at the band's bottom edge (its padding is inside),
        // so descend to its first visible child.
        let next = band.nextElementSibling;
        while (next && next.getBoundingClientRect().height === 0) {
          next = next.nextElementSibling;
        }
        if (next) {
          let child = next.firstElementChild;
          while (child && child.getBoundingClientRect().height === 0) {
            child = child.nextElementSibling;
          }
          if (child) next = child;
        }
        const nextTop = next ? next.getBoundingClientRect().top : null;
        return {
          count: 1,
          left: Math.round(r.left),
          width: Math.round(r.width),
          bottom: Math.round(r.bottom),
          nextTop: nextTop === null ? null : Math.round(nextTop),
        };
      });
      expect(state.count, `${path} at ${width}: exactly one band`).toBe(1);
      expect(
        state.left,
        `${path} at ${width}: band flush with the window's left edge`,
      ).toBe(0);
      expect(
        state.width,
        `${path} at ${width}: band as wide as the window`,
      ).toBe(width);
      const nextTop = state.nextTop ?? 0;
      const bottom = state.bottom ?? 0;
      if (state.nextTop !== null) {
        expect(
          nextTop - bottom,
          `${path} at ${width}: at least 32px below the band`,
        ).toBeGreaterThanOrEqual(32);
      }
    }
  }
});

test("city pages keep 48px before service rows; closing bands get 64px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of CITY_PAGES) {
    await page.goto(`${path}?cb=b3ar1-city`);
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => {
      // The paragraph immediately before the grid (the last
      // theme-copy above it), not the last one on the page.
      const grid = document.querySelector("main .resource-grid");
      if (!grid) return null;
      let node = grid.previousElementSibling;
      while (node && node.tagName !== "P") {
        node = node.previousElementSibling;
      }
      if (!node) return null;
      return Math.round(
        grid.getBoundingClientRect().top - node.getBoundingClientRect().bottom,
      );
    });
    expect(gap, `${path}: 48px before the first service row`).toBeGreaterThanOrEqual(48);
  }
  for (const path of ["/industries/", "/case-studies/"]) {
    await page.goto(`${path}?cb=b3ar1-close`);
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => {
      const cta = document.querySelector("main .project-cta");
      const grid = document.querySelector(
        "main .resource-grid, main nav.case-study-index",
      );
      if (!cta || !grid) return null;
      return Math.round(
        cta.getBoundingClientRect().top - grid.getBoundingClientRect().bottom,
      );
    });
    expect(gap, `${path}: 64px before the closing band`).toBeGreaterThanOrEqual(64);
  }
});

test("no paragraph over 60 words on the 3a pages, Anderson and Greenville included", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of [
    ...PAGES,
    "/case-studies/",
    "/labs/",
  ]) {
    await page.goto(`${path}?cb=b3ar1-words`);
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => {
      const out: string[] = [];
      for (const p of document.querySelectorAll("main p")) {
        const text = (p.textContent ?? "").replace(/\s+/g, " ").trim();
        const words = text.split(/\s+/).filter(Boolean).length;
        if (words > 60) out.push(`(${words}) ${text.slice(0, 40)}`);
      }
      return out;
    });
    expect(over, `${path}: ${JSON.stringify(over.slice(0, 3))}`).toEqual([]);
  }
});

test("no monospace font in main except the sanctioned labels and code", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b3ar1-mono`);
    await page.evaluate(() => document.fonts.ready);
    const offenders = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll("main *")) {
        const family = getComputedStyle(el).fontFamily;
        if (!/mono|Courier|IBM Plex Mono/i.test(family)) continue;
        // Sanctioned: the band eyebrow, the At a glance label, code.
        if (el.closest(".style-eyebrow")) continue;
        if (el.classList.contains("style-band-facts-label")) continue;
        if (el.closest("code, pre, .theme-terminal")) continue;
        const text = (el.textContent ?? "").trim().slice(0, 32);
        if (text) out.push(`${el.tagName}.${el.className}: ${text}`);
      }
      return out.slice(0, 5);
    });
    expect(offenders, `${path}: ${JSON.stringify(offenders)}`).toEqual([]);
  }
});

test("every live Anderson and Greenville price is still on the new pages", () => {
  // Compared against the published 575fcda export (the live bytes; the
  // WAF refuses scripted fetches).
  for (const slug of ["anderson-sc", "greenville-sc"]) {
    const live = readFileSync(
      `/home/bsparks/git/nextgridit/release-check/out/service-areas/${slug}/index.html`,
      "utf-8",
    );
    const fresh = readFileSync(
      `out/service-areas/${slug}/index.html`,
      "utf-8",
    );
    const livePrices = new Set(live.match(/\$[\d,]+(\.\d{2})?/g) ?? []);
    for (const price of livePrices) {
      expect(
        fresh.includes(price),
        `${slug}: ${price} still published`,
      ).toBe(true);
    }
    expect(livePrices.size, `${slug}: prices found on the live page`).toBeGreaterThan(3);
  }
});
