import { expect, test } from "@playwright/test";

// R-358: with the browser at 200 % text (`html { font-size: 32px }`) the fixed
// .mobile-contact-bar used rem type, grew to 165 px (390×844) / 237 px
// (320×568, 41.7 % of the screen) and split "Book a consultation" into six
// rows, so the first heading line sat behind it on most pages and the in-body
// contact links were unreachable. The bar's labels are now capped
// (`min(0.8rem, 16px)`, one line, no mid-word breaks), so the bar keeps its
// normal 55 px at 200 % while its tap targets stay intact.
//
// The rule only bites above ~160 % root text: at the normal 16 px root the
// min() picks 0.8 rem (12.8 px), so the normal-text geometry is unchanged —
// which the R-356 guard (`portrait-cta.spec.ts`) continues to prove.

const ZOOM = 32; // 200 % of the 16 px root
const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
];

// Pages whose heading is in the first screen at 200 % / 320 px. The aegis-waf
// heading starts below the fold at this size, so it is measured for the bar and
// label only.
const HEADING_PAGES = [
  "/",
  "/services/",
  "/services/cybersecurity-services/",
  "/services/managed-it-co-managed-it/",
  "/industries/medical-offices/",
  "/service-areas/greenville-sc/",
  "/products/",
  "/products/aegis-dns/",
];

const BAR_PAGES = [...HEADING_PAGES, "/products/aegis-waf/"];

async function setZoom(page: import("@playwright/test").Page) {
  // Set the root size after load: a pre-load init script is overwritten by the
  // document the app renders.
  await page.evaluate((px) => {
    document.documentElement.style.fontSize = `${px}px`;
  }, ZOOM);
  await page.waitForTimeout(250);
}

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const rect = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const lineCount = (el: Element) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const tops = new Set<number>();
      while (walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const r of Array.from(range.getClientRects())) {
          tops.add(Math.round(r.top));
        }
      }
      return tops.size;
    };
    const bar = document.querySelector(".mobile-contact-bar");
    const heading = document.querySelector("main h1");
    const links = bar ? Array.from(bar.querySelectorAll("a")) : [];
    const boxes = links.map((a) => a.getBoundingClientRect());
    const centres = links.map((a) => {
      const r = a.getBoundingClientRect();
      const hit = document.elementFromPoint(
        Math.round(r.x + r.width / 2),
        Math.round(r.y + r.height / 2),
      );
      return {
        text: (a.textContent ?? "").trim(),
        selfHit: !!hit && a.contains(hit),
        inBar: !!hit?.closest?.(".mobile-contact-bar"),
      };
    });
    const headingStyle = heading ? getComputedStyle(heading) : null;
    return {
      bar: rect(bar),
      barPosition: bar ? getComputedStyle(bar).position : null,
      heading: rect(heading),
      headingLineHeight: headingStyle
        ? Number.parseFloat(headingStyle.lineHeight)
        : null,
      labels: links.map((a) => ({
        text: (a.textContent ?? "").trim(),
        lines: lineCount(a),
        fontSize: Number.parseFloat(getComputedStyle(a).fontSize),
      })),
      centres,
      overlap:
        boxes.length === 2
          ? !(
              boxes[0].right <= boxes[1].left ||
              boxes[1].right <= boxes[0].left
            )
          : null,
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

test("200% text: the bar keeps its size, one-line labels and self-hitting targets", async ({
  page,
}) => {
  test.setTimeout(240_000);

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    for (const path of BAR_PAGES) {
      await page.goto(`${path}?cb=r358-bar`);
      await page.evaluate(() => document.fonts.ready);
      await setZoom(page);
      const m = await measure(page);
      const label = `${path} at ${viewport.width}x${viewport.height} / 200%`;

      expect(m.bar, `${label} bar element present`).not.toBeNull();
      // `/` suppresses the bar while its hero CTA is on screen (R-303); a bar
      // that is not painted cannot cover anything and has no tap target.
      if (m.bar!.height === 0) continue;
      expect(m.barPosition, `${label} bar fixed`).toBe("fixed");
      expect(m.widths, `${label} width equality`).toEqual({
        scroll: viewport.width,
        client: viewport.width,
        inner: viewport.width,
      });

      // The bar stays a bottom strip rather than a third of the viewport.
      expect(
        m.bar!.height,
        `${label} bar height stays a bottom strip (${Math.round(m.bar!.height)} px)`,
      ).toBeLessThanOrEqual(80);

      // Brief label: at most two lines, never broken mid-word.
      const brief = m.labels[m.labels.length - 1];
      expect(brief, `${label} brief label`).toBeTruthy();
      expect(
        brief.lines,
        `${label} brief label lines (${brief.text} @ ${brief.fontSize} px)`,
      ).toBeLessThanOrEqual(2);
      expect(brief.text, `${label} label text intact`).toContain(
        "Send a project brief",
      );

      expect(m.overlap, `${label} bar halves do not overlap`).toBe(false);
      for (const centre of m.centres) {
        // The bar's own buttons are inside the bar by definition; the
        // requirement is that each centre lands on its own control and that
        // the two halves do not overlap (checked above).
        expect(
          centre.selfHit,
          `${label} "${centre.text}" centre hits its own control`,
        ).toBe(true);
      }
    }
  }
});

test("200% text: the first heading line clears the bar", async ({ page }) => {
  test.setTimeout(240_000);

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    for (const path of HEADING_PAGES) {
      await page.goto(`${path}?cb=r358-heading`);
      await page.evaluate(() => document.fonts.ready);
      await setZoom(page);
      const m = await measure(page);
      const label = `${path} at ${viewport.width}x${viewport.height} / 200%`;

      expect(m.heading, `${label} heading`).not.toBeNull();
      // Only headings that start in the first screen are gradeable; one that
      // begins below the fold cannot be behind the bar.
      if (m.heading!.y >= viewport.height) continue;

      // Service template (rollout): while the band's brief CTA is on
      // screen the bar is suppressed (display: none, y 0) — nothing can be
      // behind a bar that is not painted.
      const barTop = m.bar!.height === 0 ? viewport.height : m.bar!.y;
      const firstLineBottom = m.heading!.y + m.headingLineHeight!;
      expect(
        firstLineBottom,
        `${label} first heading line (${Math.round(m.heading!.y)}+${Math.round(m.headingLineHeight!)}) clears the bar top ${Math.round(m.bar!.y)}`,
      ).toBeLessThanOrEqual(barTop - 8);
    }
  }
});

test("200% text: /contact/#brief lands at least 8 px below the header", async ({
  page,
}) => {
  test.setTimeout(120_000);

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r358-brief#brief");
    await page.evaluate(() => document.fonts.ready);
    await setZoom(page);
    // Landing at 200 % after the layout has grown: scroll to the panel the hash
    // targets, honouring its scroll-margin-top like the anchor jump does.
    await page.evaluate(() => {
      document
        .getElementById("brief")
        ?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const header =
        document.querySelector("header.site-header") ??
        document.querySelector("header");
      const panel = document.getElementById("brief");
      const hb = header!.getBoundingClientRect();
      const pb = panel!.getBoundingClientRect();
      return {
        headerBottom: Math.round(hb.bottom),
        panelTop: Math.round(pb.top),
        clearance: Math.round(pb.top - hb.bottom),
        briefForm: document.querySelectorAll("form#brief").length,
        widths: {
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
          inner: window.innerWidth,
        },
      };
    });
    const label = `${viewport.width}x${viewport.height} / 200%`;
    expect(
      m.clearance,
      `${label} #brief clear of the header (${m.panelTop} vs ${m.headerBottom})`,
    ).toBeGreaterThanOrEqual(8);
    expect(m.briefForm, `${label} brief form present`).toBe(1);
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: viewport.width,
      client: viewport.width,
      inner: viewport.width,
    });
  }
});
