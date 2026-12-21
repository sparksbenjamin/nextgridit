import { expect, test } from "@playwright/test";

// R-380: guide article bodies had no in-body route to the brief form — the two
// sampled CTAs pointed at /contact/ (no anchor) and landed the form 851 px
// (1440) / 931 px (390) below the sticky header. Each article now carries an
// in-body a[href="/contact/#brief"]; activating it must switch to the brief
// door and leave #brief at least 8 px below the sticky header, reusing the
// R-42 hydration alignment (no second scroll routine).

const GUIDES = [
  "/guides/hipaa-security-assessment-checklist/",
  "/guides/why-local-dns-matters/",
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

const CLEARANCE = 8;

for (const path of GUIDES) {
  for (const viewport of VIEWPORTS) {
    test(`${path} at ${viewport.width}x${viewport.height}: body CTA lands on the brief panel`, async ({
      page,
    }) => {
      const label = `${path} @ ${viewport.width}x${viewport.height}`;
      await page.setViewportSize(viewport);
      await page.goto(`${path}?cb=r380-guide-${viewport.width}`);
      await page.evaluate(() => document.fonts.ready);

      // The CTA lives in the article body, inside <main>, not in nav.
      const cta = page.locator('main article a[href="/contact/#brief"]').first();
      await expect(cta, `${label}: in-body CTA`).toBeVisible();
      const headerOnly = await page.locator(".site-header a[href='/contact/#brief']").count();
      expect(headerOnly, `${label}: header CTA is separate`).toBeGreaterThan(0);

      await cta.click();
      await page.waitForURL(/\/contact\/#brief$/);
      await page.evaluate(() => document.fonts.ready);
      // R-42 alignment runs on activation and again once late layout settles.
      await page.waitForTimeout(600);

      const m = await page.evaluate(() => {
        const header =
          document.querySelector("header.site-header") ??
          document.querySelector("header");
        const panel = document.getElementById("brief");
        const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
        const panelTop = panel ? panel.getBoundingClientRect().top : null;
        return {
          hash: window.location.hash,
          briefForm: document.querySelectorAll("form#brief").length,
          headerBottom,
          panelTop,
          clearance: panelTop === null ? null : panelTop - headerBottom,
          widths: {
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
            inner: window.innerWidth,
          },
        };
      });

      expect(m.hash, `${label}: hash`).toBe("#brief");
      expect(m.briefForm, `${label}: the brief form is the door`).toBe(1);
      expect(m.panelTop, `${label}: #brief present`).not.toBeNull();
      expect(
        m.clearance,
        `${label}: clearance ${m.clearance?.toFixed(1)} px (panel ${m.panelTop?.toFixed(1)} vs header ${m.headerBottom.toFixed(1)})`,
      ).toBeGreaterThanOrEqual(CLEARANCE);
      // sanity: the form panel is on-screen, not parked far down the page
      expect(m.panelTop!, `${label}: panel in view`).toBeLessThan(viewport.height);
      expect(m.widths, `${label}: width equality`).toEqual({
        scroll: viewport.width,
        client: viewport.width,
        inner: viewport.width,
      });
    });
  }
}
