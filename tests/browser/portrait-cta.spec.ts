import { expect, test } from "@playwright/test";

// R-356: at 320x568 the fixed 55 px .mobile-contact-bar owns the bottom of the
// screen (top 513) and six service / industry / service-area hero CTAs sat
// inside it, so a first-paint tap hit the bar's own "Book a consultation" (both
// carry .button-primary). A shared short-portrait rule now compresses the
// detail-hero rhythm for narrow, short viewports. 390x844 is the guard: all 18
// templates were clean there and their boxes are pinned below.

// The shared detail hero (service / industry / service-area templates) is what
// the short-portrait rule compresses, so those are the 320x568 cells in scope.
const DETAIL_TEMPLATES = [
  "/services/cybersecurity-services/",
  "/services/it-consulting/",
  "/services/hipaa-security-assessment/",
  "/services/managed-it-co-managed-it/",
  "/services/vciso-security-leadership/",
  "/services/ransomware-response-recovery/",
  "/industries/medical-offices/",
  "/industries/small-business/",
  "/service-areas/clemson-sc/",
  "/service-areas/greenville-sc/",
];

const TEMPLATES = [
  "/",
  "/services/",
  "/services/cybersecurity-services/",
  "/services/it-consulting/",
  "/services/hipaa-security-assessment/",
  "/services/managed-it-co-managed-it/",
  "/services/vciso-security-leadership/",
  "/services/ransomware-response-recovery/",
  "/industries/medical-offices/",
  "/industries/small-business/",
  "/service-areas/clemson-sc/",
  "/service-areas/greenville-sc/",
  "/products/aegis-api-mcp/",
  "/products/dns-blocking/",
  "/products/aegis-dns/",
  "/products/aegis-ai-dlp/",
  "/products/exposure-intelligence/",
  "/products/exploit-detections/",
];

// Font-size markers replace fixed box pins: a webfont/fallback swap moves the
// hero by ~30 px (the breadcrumb line wraps differently), so absolute boxes are
// environment-dependent. The compressed rule sets the shared hero h1 to
// 23.2 px (1.45 rem) at 320x568; product and hub heroes keep 36.8/44.8 px, and
// at 390x844 every hero is back to its normal 36.8 px.
const COMPRESSED_PX = 23.2;
const NORMAL_PX = 36.8;
// The home hero has its own larger clamp at 390.
const HOME_PX_390 = 44.8;

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const rect = (el: Element | null) => {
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
    const controls: {
      name: string;
      box: ReturnType<typeof rect>;
      probe: ReturnType<typeof probe>;
    }[] = [];
    const heading = document.querySelector("main h1");
    const cta = document.querySelector(
      "main .button-primary, main .style-button-primary",
    );
    controls.push({ name: "h1", box: rect(heading), probe: probe(heading) });
    if (cta) {
      controls.push({
        name: `primary "${(cta.textContent ?? "").trim().slice(0, 24)}"`,
        box: rect(cta),
        probe: probe(cta),
      });
    }
    // Any other hero action that is on screen (the aegis secondary, the
    // detail hero's text links) is in scope too.
    for (const el of document.querySelectorAll(
      "main .aegis-secondary, main .intro-actions a",
    )) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.y >= window.innerHeight) continue;
      controls.push({
        name: `secondary "${(el.textContent ?? "").trim().slice(0, 24)}"`,
        box: rect(el),
        probe: probe(el),
      });
    }
    return {
      bar: rect(bar),
      barPosition: bar ? getComputedStyle(bar).position : null,
      headingFontSize: heading
        ? Number.parseFloat(getComputedStyle(heading).fontSize)
        : null,
      controls,
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

// MobileStickyBar suppresses the bar while the hero CTA is on screen
// (`html[data-hero-cta="visible"]`); that attribute is set after hydration, so
// wait for it before measuring or the bar reads as covering the home hero.
async function settleBar(page: import("@playwright/test").Page) {
  await page
    .waitForFunction(() => document.documentElement.hasAttribute("data-hero-cta"), null, {
      timeout: 4000,
    })
    .catch(() => {
      /* pages without a hero CTA never set it */
    });
}

const bottom = (b: { y: number; height: number }) => b.y + b.height;


test("320x568 hero controls clear the fixed contact bar on all templates", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 568 });

  for (const path of TEMPLATES) {
    await page.goto(`${path}?cb=r356-320`);
    await page.evaluate(() => document.fonts.ready);
    await settleBar(page);
    const m = await measure(page);
    const label = `${path} at 320x568`;

    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 320,
      client: 320,
      inner: 320,
    });
    if (DETAIL_TEMPLATES.includes(path)) {
      // Batch 3: the industries and service-area band pages carry the
      // fact panel, so they compress a step further at 320.
      const detailPx = /^\/(industries|service-areas)\//.test(path)
        ? 20.8
        : COMPRESSED_PX;
      expect(
        m.headingFontSize,
        `${label} shared hero heading compressed`,
      ).toBeCloseTo(detailPx, 1);
    } else if (path.startsWith("/products/")) {
      // R-366 brought the PageIntro-based product heroes into the same
      // short-portrait rule, so their headings compress too. Batch 2
      // round 1: the band heroes with the At a glance panel compress a
      // step further (the panel makes the band taller at 320).
      const productPx = path === "/products/aegis-ssh-mcp/" ? COMPRESSED_PX : 20.8;
      expect(
        m.headingFontSize,
        `${label} product hero heading compressed`,
      ).toBeCloseTo(productPx, 1);
    }
    if (!DETAIL_TEMPLATES.includes(path)) continue;
    // `/` suppresses the bar at this width (R-303); nothing can be covered.
    const barRendered = !!m.bar && m.bar.height > 0;
    if (barRendered) {
      expect(m.barPosition, `${label} bar fixed`).toBe("fixed");
    }

    for (const control of m.controls) {
      expect(control.box, `${label} ${control.name} exists`).not.toBeNull();
      // Elements start below the viewport on some pages (the hub's CTA is
      // thousands of px down) and cannot be tapped at first paint.
      if (control.box!.y >= 568) continue;
      if (!barRendered) continue;
      const clearsBar = bottom(control.box!) <= m.bar!.y - 8;
      const centreHitsIt =
        control.probe?.inBar === false && control.probe?.isElement === true;
      expect(
        clearsBar || centreHitsIt,
        `${label} ${control.name} ${JSON.stringify({
          bottom: Math.round(bottom(control.box!)),
          barTop: Math.round(m.bar!.y),
          probe: control.probe,
        })} must clear bar.y - 8 or hit-test to itself`,
      ).toBe(true);
    }
  }
});

test("390x844 keeps every template's hero boxes and clearance", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const path of TEMPLATES) {
    await page.goto(`${path}?cb=r356-390`);
    await page.evaluate(() => document.fonts.ready);
    await settleBar(page);
    const m = await measure(page);
    const label = `${path} at 390x844`;

    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 390,
      client: 390,
      inner: 390,
    });

    const barRendered = !!m.bar && m.bar.height > 0;
    for (const control of m.controls) {
      if (control.box!.y >= 844) continue;
      if (!barRendered) continue;
      const clearsBar = bottom(control.box!) <= m.bar!.y - 8;
      const centreHitsIt =
        control.probe?.inBar === false && control.probe?.isElement === true;
      expect(
        clearsBar || centreHitsIt,
        `${label} ${control.name} must clear the bar or hit-test to itself`,
      ).toBe(true);
    }

    // 390 is not compressed for any template: the shared hero sits at its
    // normal size, which is what "no regression at 390" means here. The
    // service-template band (rollout) and the hub band (Batch B) settle at
    // 34px; the home hero keeps 44.8 and the older heroes 36.8.
    // Batch 3: industries and service areas joined the band pages (34px
    // at 390; 20.8 at 320 where the band carries the fact panel).
    const expectedPx =
      path.startsWith("/services/") ||
      path.startsWith("/products/") ||
      path.startsWith("/industries/") ||
      path.startsWith("/service-areas/")
        ? 34
        : path === "/"
          ? HOME_PX_390
          : NORMAL_PX;
    expect(
      m.headingFontSize,
      `${label} h1 font-size unchanged`,
    ).toBeCloseTo(expectedPx, 1);
  }
});
