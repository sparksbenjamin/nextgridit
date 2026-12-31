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
    const secondary = [...document.querySelectorAll("main a")].find((a) =>
      (a.textContent ?? "").includes("View the repo on GitHub"),
    ) ?? null;
    const primary = [...document.querySelectorAll("main a")].find((a) =>
      (a.textContent ?? "").includes("Have us set it up"),
    ) ?? null;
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
    // WAF page redesign (2026-12-30): re-measured after the phone hero
    // compaction and the data-hero-cta marker. At 390 and 320 the bar is
    // suppressed (display: none) while the hero brief CTA is on screen
    // (R-303 pattern, like the homepage), so its box is 0x0 at y 0.
    {
      viewport: { width: 844, height: 390 },
      bar: 335,
      heading: { top: 178, left: 24, bottom: 308 },
      secondary: { top: 479, left: 24, bottom: 533 },
      primary: { top: 479, left: 272, bottom: 533 },
    },
    {
      viewport: { width: 812, height: 375 },
      bar: 320,
      heading: { top: 178, left: 24, bottom: 303 },
      secondary: { top: 475, left: 24, bottom: 529 },
      primary: { top: 475, left: 272, bottom: 529 },
    },
    {
      viewport: { width: 667, height: 375 },
      bar: 320,
      heading: { top: 170, left: 24, bottom: 296 },
      secondary: { top: 412, left: 24, bottom: 466 },
      primary: { top: 412, left: 272, bottom: 466 },
    },
    {
      viewport: { width: 736, height: 414 },
      bar: 359,
      heading: { top: 178, left: 24, bottom: 298 },
      secondary: { top: 470, left: 24, bottom: 524 },
      primary: { top: 470, left: 272, bottom: 524 },
    },
    {
      viewport: { width: 390, height: 844 },
      bar: 0,
      heading: { top: 162, left: 24, bottom: 284 },
      secondary: { top: 425, left: 24, bottom: 479 },
      primary: { top: 491, left: 24, bottom: 543 },
    },
    {
      viewport: { width: 320, height: 568 },
      bar: 0,
      heading: { top: 154, left: 24, bottom: 243 },
      secondary: { top: 399, left: 24, bottom: 447 },
      primary: { top: 459, left: 24, bottom: 506 },
    },
  ];

  for (const row of expected) {
    await page.setViewportSize(row.viewport);
    await page.goto("/products/aegis-waf/?cb=r355-pin");
    await page.evaluate(() => document.fonts.ready);
    // Give the bar-suppression IntersectionObserver its initial callback
    // before pinning the bar box (it is display: none at 390/320 while the
    // hero brief CTA is on screen).
    await page.waitForTimeout(300);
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
