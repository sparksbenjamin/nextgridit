import { expect, test } from "@playwright/test";

// R-355 (extends R-345): /products/aegis-waf/ above 850 px renders the hero as
// two columns with `align-items: end`, so the h1 sat at the bottom of a row
// whose height the copy column decides. At 896x414 and 932x430 the fixed
// .mobile-contact-bar (top 359 / 375) covered the h1 and the secondary
// "Explore on GitHub" action. The short-landscape block now start-aligns that
// row and keeps the two hero actions on one line inside the band. Everything
// at or below 844 px wide is untouched, which the pinned boxes below prove.

const BAR_AIR = 8;

type Box = { x: number; y: number; width: number; height: number };

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const box = (el: Element | null): Box | null => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const probe = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const point = {
        x: Math.round(r.x + r.width / 2),
        y: Math.round(r.y + r.height / 2),
      };
      const hit = document.elementFromPoint(point.x, point.y);
      return {
        point,
        node: hit ? hit.tagName : null,
        inBar: !!hit?.closest?.(".mobile-contact-bar"),
        isElement: !!hit && el.contains(hit),
      };
    };
    const bar = document.querySelector(".mobile-contact-bar");
    const heading = document.querySelector("main h1");
    const secondary = document.querySelector("main .aegis-secondary");
    const primary = document.querySelector("main .aegis-primary");
    return {
      barBox: box(bar),
      heading: box(heading),
      headingProbe: probe(heading),
      secondary: box(secondary),
      secondaryProbe: probe(secondary),
      primary: box(primary),
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

const bottom = (b: Box) => b.y + b.height;
const rounded = (b: Box | null) => ({
  top: Math.round(b!.y),
  left: Math.round(b!.x),
  bottom: Math.round(bottom(b!)),
});

test("/products/aegis-waf/ hero clears the bar from 844 through 932 px wide", async ({
  page,
}) => {
  test.setTimeout(180_000);

  for (const viewport of [
    { width: 844, height: 390 },
    { width: 896, height: 414 },
    { width: 932, height: 430 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/products/aegis-waf/?cb=r355-matrix");
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    const label = `${viewport.width}x${viewport.height}`;

    expect(m.barBox, `${label} bar rendered`).not.toBeNull();
    expect(m.barBox!.y, `${label} bar top`).toBe(viewport.height - 55);
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: viewport.width,
      client: viewport.width,
      inner: viewport.width,
    });

    for (const [name, box, probe] of [
      ["h1", m.heading, m.headingProbe],
      ["aegis-secondary", m.secondary, m.secondaryProbe],
    ] as const) {
      expect(box, `${label} ${name} exists`).not.toBeNull();
      // Anything that reaches the bar band must finish with air above it; an
      // element wholly below the viewport is not painted under the bar.
      if (box!.y < m.barBox!.y + m.barBox!.height) {
        expect(
          bottom(box!),
          `${label} ${name} "${probe?.node ?? ""}" ends ≥${BAR_AIR}px above the bar`,
        ).toBeLessThanOrEqual(m.barBox!.y - BAR_AIR);
      }
      // The centre of anything on screen must not resolve into the bar.
      if (box!.y < viewport.height) {
        expect(
          probe!.inBar,
          `${label} ${name} centre ${JSON.stringify(probe!.point)} hit ${probe!.node}`,
        ).toBe(false);
      }
    }
  }
});

test("/products/aegis-waf/ keeps its boxes below the 851 px two-column break", async ({
  page,
}) => {
  test.setTimeout(180_000);
  // Values measured on 1dbf4278 before this fix; the short-landscape block is
  // scoped to min-width 851 px, so every one of these must be byte-identical.
  // Row E (2026-12-29): re-measured on the rewritten hero (single-line h1,
  // longer lede, README banner figure) from the built export.
  const expected = [
    {
      viewport: { width: 844, height: 390 },
      bar: 335,
      heading: { top: 212, left: 34, bottom: 240 },
      secondary: { top: 413, left: 207, bottom: 465 },
      primary: { top: 413, left: 34, bottom: 465 },
    },
    {
      viewport: { width: 812, height: 375 },
      bar: 320,
      heading: { top: 212, left: 32, bottom: 239 },
      secondary: { top: 412, left: 205, bottom: 464 },
      primary: { top: 412, left: 32, bottom: 464 },
    },
    {
      viewport: { width: 667, height: 375 },
      bar: 320,
      heading: { top: 212, left: 27, bottom: 236 },
      secondary: { top: 409, left: 200, bottom: 461 },
      primary: { top: 409, left: 27, bottom: 461 },
    },
    {
      viewport: { width: 736, height: 414 },
      bar: 359,
      heading: { top: 212, left: 29, bottom: 237 },
      secondary: { top: 410, left: 202, bottom: 462 },
      primary: { top: 410, left: 29, bottom: 462 },
    },
    // The portrait rows move by design in the R-345 portrait pass (the hero
    // actions now clear the bar); the landscape rows above are what prove the
    // min-width 851 px scoping.
    {
      viewport: { width: 390, height: 844 },
      bar: 789,
      heading: { top: 295, left: 20, bottom: 340 },
      secondary: { top: 716, left: 20, bottom: 768 },
      primary: { top: 657, left: 20, bottom: 707 },
    },
    {
      // R-545 moved this portrait row by a uniform -30 px: the breadcrumb band
      // below 361 px now wraps with a tighter row gap and a 2 px bottom margin,
      // so the trail above the hero takes one row where it took two. Re-measured
      // on the 9aa1cf8 export. The 390 and 736 rows are unchanged, which is what
      // this test exists to prove about the min-width: 851px scoping.
      viewport: { width: 320, height: 568 },
      bar: 513,
      heading: { top: 265, left: 20, bottom: 302 },
      secondary: { top: 764, left: 20, bottom: 816 },
      primary: { top: 705, left: 20, bottom: 755 },
    },
  ];

  for (const row of expected) {
    await page.setViewportSize(row.viewport);
    await page.goto("/products/aegis-waf/?cb=r355-pin");
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    const label = `${row.viewport.width}x${row.viewport.height}`;
    expect(Math.round(m.barBox!.y), `${label} bar top`).toBe(row.bar);
    expect(rounded(m.heading), `${label} h1 box`).toEqual(row.heading);
    expect(rounded(m.secondary), `${label} secondary box`).toEqual(
      row.secondary,
    );
    expect(rounded(m.primary), `${label} primary box`).toEqual(row.primary);
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: row.viewport.width,
      client: row.viewport.width,
      inner: row.viewport.width,
    });
  }
});
