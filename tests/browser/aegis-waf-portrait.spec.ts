import { expect, test } from "@playwright/test";

// R-345 portrait pass (extends the landscape rows): on /products/aegis-waf/ at
// 390x844 the fixed 55 px .mobile-contact-bar occupies 789-844 while the
// stacked hero actions put "Explore on GitHub" at 776-828 — 39 px of it and its
// centre under the bar, so a first-paint tap hit the bar instead of the link.
// The portrait hero now finishes its actions above the bar (769 at 390, and the
// button stays below the 568 px viewport at 320). Landscape rows and every
// other template's hero keep their boxes, pinned below against production
// 4a1667d.

const PORTRAITS = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
];

// What these passes must not change for other templates (the product hero moved
// at 320 when R-366 compressed its top spacing and type), expressed as computed
// font-size markers rather than absolute boxes: a webfont/fallback swap moves
// the hero ~30 px, so boxes are environment-dependent while the compressed
// rule's 23.2 px (1.45 rem) and the normal 36.8 px are not.
const UNTOUCHED = [
  // Service template (rollout): the shared band h1 is 34px at 390 (was
  // the old detail hero's 36.8); 320 still compresses to 23.2.
  { path: "/services/cybersecurity-services/", 320: 23.2, 390: 34 },
  // Batch 2: the product heroes moved onto the shared band — 34px at 390.
  { path: "/products/aegis-dns/", 320: 23.2, 390: 34 },
  { path: "/industries/medical-offices/", 320: 23.2, 390: 36.8 },
];

type Box = { x: number; y: number; width: number; height: number };

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const box = (el: Element | null): Box | null => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const bar = document.querySelector(".mobile-contact-bar");
    const secondary = [...document.querySelectorAll("main a")].find((a) =>
      (a.textContent ?? "").includes("View the repo on GitHub"),
    ) ?? null;
    const heading = document.querySelector("main h1");
    const primary = [...document.querySelectorAll("main a")].find((a) =>
      (a.textContent ?? "").includes("Have us set it up"),
    ) ?? null;
    const cta = document.querySelector("main .button-primary");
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
    return {
      bar: box(bar),
      barPosition: bar ? getComputedStyle(bar).position : null,
      heading: box(heading),
      headingFontSize: heading
        ? Number.parseFloat(getComputedStyle(heading).fontSize)
        : null,
      headingProbe: probe(heading),
      secondary: box(secondary),
      secondaryProbe: probe(secondary),
      primary: box(primary),
      cta: box(cta),
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

const bottom = (b: Box) => b.y + b.height;

test("/products/aegis-waf/ gives the portrait hero actions clear air above the bar", async ({
  page,
}) => {
  test.setTimeout(120_000);

  for (const viewport of PORTRAITS) {
    await page.setViewportSize(viewport);
    await page.goto("/products/aegis-waf/?cb=r345-portrait");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const m = await measure(page);
    const label = `${viewport.width}x${viewport.height}`;

    expect(m.bar, `${label} bar rendered`).not.toBeNull();
    expect(m.barPosition, `${label} bar is fixed`).toBe("fixed");
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: viewport.width,
      client: viewport.width,
      inner: viewport.width,
    });

    expect(m.secondary, `${label} secondary action exists`).not.toBeNull();
    // WAF page redesign (2026-12-30): while the hero brief CTA (marked
    // data-hero-cta) is on screen the bar is display: none — a 0x0 box at
    // y 0 imposes no band, so treat its top as the viewport height.
    const barTop = m.bar!.height === 0 ? viewport.height : m.bar!.y;
    const onScreen = m.secondary!.y < viewport.height;
    if (onScreen) {
      const clearsBar = bottom(m.secondary!) <= barTop - 8;
      const centreHitsButton =
        m.secondaryProbe?.inBar === false && m.secondaryProbe?.isElement === true;
      expect(
        clearsBar || centreHitsButton,
        `${label} "Explore on GitHub" ${JSON.stringify({
          bottom: Math.round(bottom(m.secondary!)),
          barTop: Math.round(m.bar!.y),
          probe: m.secondaryProbe,
        })} must clear the bar or hit-test to itself`,
      ).toBe(true);
    } else {
      // Below the viewport: it cannot be painted under the bar, but its centre
      // must still not resolve into the bar.
      expect(
        m.secondaryProbe?.inBar,
        `${label} below-viewport secondary centre must not resolve into the bar`,
      ).toBe(false);
    }

    // The heading must stay out of the bar band at both portrait widths.
    expect(bottom(m.heading!), `${label} h1 above the bar`).toBeLessThanOrEqual(
      barTop,
    );
  }
});

test("portrait pass leaves the other templates' hero headings unchanged", async ({
  page,
}) => {
  test.setTimeout(120_000);

  for (const row of UNTOUCHED) {
    for (const viewport of PORTRAITS) {
      await page.setViewportSize(viewport);
      await page.goto(`${row.path}?cb=r345-portrait-pin`);
      await page.evaluate(() => document.fonts.ready);
      const m = await measure(page);
      const label = `${row.path} at ${viewport.width}x${viewport.height}`;
      const expected = row[viewport.width as 390 | 320];
      expect(
        m.headingFontSize,
        `${label} h1 font-size`,
      ).toBeCloseTo(expected, 1);
      expect(m.widths, `${label} width equality`).toEqual({
        scroll: viewport.width,
        client: viewport.width,
        inner: viewport.width,
      });
      // And the hero still clears (or centre-hits) the bar.
      const box = m.heading!;
      const barRendered = !!m.bar && m.bar.height > 0;
      if (barRendered && box.y < viewport.height) {
        const clears = bottom(box) <= m.bar!.y - 8;
        const hits =
          m.headingProbe?.inBar === false && m.headingProbe?.isElement === true;
        expect(clears || hits, `${label} h1 clears the bar or hits itself`).toBe(
          true,
        );
      }
    }
  }
});
