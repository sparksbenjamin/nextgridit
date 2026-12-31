import { expect, test } from "@playwright/test";

// Batch 3a round 3 (fleet-ops/handoffs/batch3a-round3-fix-2026-12-31.md).
// Shown red on fff38f5 first.

const norm = (t: string) => t.replace(/\s+/g, " ").trim().replace(/[.]$/, "");

test("no six-word sentence repeats in a page's main text", async ({ page }) => {
  test.setTimeout(900_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  // Ignored regions: shared cards, FAQ questions, closing bands.
  const paths = [
    "/compliance/",
    "/service-areas/anderson-sc/",
    "/service-areas/greenville-sc/",
    "/industries/medical-offices/",
    "/process/",
    "/faq/",
    "/local-first/",
    "/project-fit/",
    "/company-facts/",
    "/labs/",
  ];
  for (const path of paths) {
    await page.goto(`${path}?cb=b3ar3`);
    const dupes = await page.evaluate(() => {
      const skip = (el: Element) =>
        el.closest("[data-shared-card], .style-band, footer, .mobile-contact-bar") !==
        null;
      const seen = new Map<string, number>();
      for (const el of document.querySelectorAll(
        "main p, main li, main dd, main dt",
      )) {
        if (skip(el)) continue;
        if (el.querySelector("p, li, dd")) continue;
        const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
        // Questions are legitimately repeated (FAQ + cards).
        if (text.endsWith("?")) continue;
        for (const part of text.split(/(?<=[.!?])\s+/)) {
          const sent = part.trim().replace(/[.]$/, "");
          if (sent.split(" ").filter(Boolean).length >= 6) {
            seen.set(sent, (seen.get(sent) ?? 0) + 1);
          }
        }
      }
      return [...seen.entries()]
        .filter(([, n]) => n > 1)
        .map(([sent, n]) => `${n}x ${sent.slice(0, 60)}`);
    });
    expect(dupes, `${path}: ${JSON.stringify(dupes.slice(0, 4))}`).toEqual([]);
  }
});

test("Anderson prints each price line once, name and price on one line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/service-areas/anderson-sc/?cb=b3ar3-rows");
  const r = await page.evaluate(() => {
    // strip the RSC script payloads that live inside main
    const mainEl = document.querySelector("main");
    mainEl?.querySelectorAll("script").forEach((el) => el.remove());
    const text = mainEl?.textContent ?? "";
    const once = (needle: string) =>
      text.split(needle).length - 1 === 1 ? true : needle;
    const rows = [...document.querySelectorAll("main .price-rows li strong")]
      .map((el) => {
        const line = (el.parentElement as HTMLElement).textContent ?? "";
        return { name: el.textContent, oneLine: line.includes("$"), line };
      });
    return {
      limit: once("What the review does not do is promise coverage"),
      closing: once("Up to the full assessment fee is credited"),
      rows,
    };
  });
  expect(r.limit).toBe(true);
  expect(r.closing).toBe(true);
  for (const row of r.rows) {
    expect(row.oneLine, `${row.name}: ${row.line.slice(0, 70)}`).toBe(true);
  }
  expect(r.rows.length).toBe(6);
});

test("Greenville rows have the one-line shape too", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/service-areas/greenville-sc/?cb=b3ar3-gvl");
  const r = await page.evaluate(() =>
    [...document.querySelectorAll("main .price-rows li strong")].map((el) => {
      const line = (el.parentElement as HTMLElement).textContent ?? "";
      return { name: el.textContent, oneLine: line.includes("$") };
    }),
  );
  expect(r.length).toBe(5);
  for (const row of r) expect(row.oneLine, `${row.name}`).toBe(true);
});

test("every page with a ProjectCTA closing band keeps 64px before it", async ({
  page,
}) => {
  // Round-3 carry-over: measure from the bottom of the LAST element
  // before .project-cta, on every page that closes with one.
  const paths = [
    "/compliance/",
    "/about/",
    "/case-studies/",
    "/company-facts/",
    "/faq/",
    "/industries/",
    "/local-first/",
    "/process/",
    "/project-fit/",
    "/service-areas/",
    "/technologies/",
  ];
  for (const path of paths) {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(`${path}?cb=b3b-gap-${width}`);
      await page.evaluate(() => document.fonts.ready);
      const gap = await page.evaluate(() => {
        const cta = document.querySelector("main .project-cta");
        if (!cta) return -1;
        let lastBottom = 0;
        for (const el of cta.parentElement?.children ?? []) {
          if (el === cta) continue;
          const r = el.getBoundingClientRect();
          if (r.height > 0) lastBottom = Math.max(lastBottom, r.bottom);
        }
        return Math.round(cta.getBoundingClientRect().top - lastBottom);
      });
      expect(gap, `${path} at ${width}`).toBeGreaterThanOrEqual(64);
    }
  }
});
