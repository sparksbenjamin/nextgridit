import { expect, test } from "@playwright/test";

// R-345: at 844x390 (phone landscape) the fixed .mobile-contact-bar claims the
// bottom 55 px of a 390 px viewport. The hero kept its portrait rhythm there,
// so on 15 templates the h1 or the primary CTA painted underneath the bar:
//   h1      /                                 161-457
//   h1      /products/aegis-waf/              339-494
//   CTA     /services/cybersecurity-services/ 352-404
//           /services/it-consulting/          352-404
//           /services/hipaa-security-assessment/
//           /industries/medical-offices/
//           /industries/small-business/
//           /service-areas/clemson-sc/
//           /service-areas/greenville-sc/     383-434
//           /products/aegis-api-mcp/          322-374
//           /products/dns-blocking/
//           /products/aegis-dns/
//           /products/aegis-ai-dlp/
//           /products/exposure-intelligence/
//           /products/exploit-detections/
// One shared-template rule now compresses the hero rhythm for short landscape
// viewports (min-width 641px, max-height 470px) and nothing else: portrait and
// desktop keep the exact geometry they had on 64c061ed, which the second and
// third cases pin against the pre-fix measurements.

const LANDSCAPE = { width: 844, height: 390 };
const BAR_AIR = 8;

// Templates whose own primary CTA is the thing under the bar.
const CTA_TEMPLATES = [
  "/services/cybersecurity-services/",
  "/services/it-consulting/",
  "/services/hipaa-security-assessment/",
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

// Templates whose h1 was under the bar; they have no hero CTA in the viewport.
const HEADING_TEMPLATES = ["/", "/products/aegis-waf/"];

// Templates that were already clear and must stay clear: aegis-ssh-mcp (CTA
// below the fold) and the three service pages that cleared by only 5 px.
const CLEAR_TEMPLATES = [
  "/products/aegis-ssh-mcp/",
  "/services/managed-it-co-managed-it/",
  "/services/vciso-security-leadership/",
  "/services/ransomware-response-recovery/",
];

type Box = { x: number; y: number; width: number; height: number };

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const bar = document.querySelector(".mobile-contact-bar");
    const heading = document.querySelector("main h1");
    const cta = document.querySelector(
      "main .hero .button-primary, main .button-primary, main .style-button-primary",
    );
    const rect = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const ctaRect = rect(cta);
    const hit = ctaRect
      ? (() => {
          const point = {
            x: Math.round(ctaRect.x + ctaRect.width / 2),
            y: Math.round(ctaRect.y + ctaRect.height / 2),
          };
          const found = document.elementFromPoint(point.x, point.y);
          return {
            point,
            inside:
              !!found && !!cta && (found === cta || cta.contains(found)),
            node: found ? found.tagName : null,
          };
        })()
      : null;
    const barStyle = bar ? getComputedStyle(bar) : null;
    return {
      bar: rect(bar),
      barPosition: bar ? barStyle!.position : null,
      // R-835: the homepage hero's [data-hero-cta] now sits on the lead-offer
      // block near the top of the hero, so MobileStickyBar suppresses the
      // contact bar while it is on screen (html[data-hero-cta="visible"]).
      barRendered: !!bar && barStyle!.display !== "none" && rect(bar)!.height > 0,
      heroCtaVisible: document.documentElement.dataset.heroCta === "visible",
      heading: rect(heading),
      headingFontSize: heading
        ? Number.parseFloat(getComputedStyle(heading).fontSize)
        : null,
      cta: ctaRect,
      ctaText: cta ? (cta.textContent ?? "").trim().slice(0, 40) : null,
      hit,
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

const bottom = (box: Box) => box.y + box.height;

test("landscape hero clears the fixed contact bar on every colliding template", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize(LANDSCAPE);

  for (const path of [...CTA_TEMPLATES, ...HEADING_TEMPLATES, ...CLEAR_TEMPLATES]) {
    await page.goto(`${path}?cb=r345-landscape`);
    await page.evaluate(() => document.fonts.ready);
    // R-835: "/" sets html[data-hero-cta] only after hydration; wait for it
    // so the bar's suppressed state is settled before measuring.
    if (path === "/") {
      await page
        .waitForFunction(
          () => document.documentElement.hasAttribute("data-hero-cta"),
          null,
          { timeout: 4000 },
        )
        .catch(() => {});
    }
    const m = await measure(page);
    const label = `${path} at 844x390`;

    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 844,
      client: 844,
      inner: 844,
    });

    // The heading never reaches into the bar band.
    expect(m.heading, `${label} has a heading`).not.toBeNull();

    // R-835: on "/" the lead-offer block carries [data-hero-cta], so the
    // sticky bar is deliberately suppressed while it is on screen — nothing
    // can collide with a bar that is not painted. The contract there is that
    // the offer CTA itself fits inside the viewport.
    if (path === "/" && m.heroCtaVisible) {
      expect(m.barRendered, `${label} bar suppressed with the offer visible`).toBe(
        false,
      );
      expect(m.cta, `${label} has the offer CTA`).not.toBeNull();
      expect(m.cta!.y, `${label} offer CTA top >= 0`).toBeGreaterThanOrEqual(0);
      expect(
        bottom(m.cta!),
        `${label} offer CTA inside the viewport`,
      ).toBeLessThanOrEqual(LANDSCAPE.height);
      continue;
    }

    // Service template (rollout): the band's own brief CTA carries
    // data-hero-cta, so while any part of it is on screen the bar is
    // suppressed (R-303, like the homepage). Nothing can be under a bar
    // that is not painted.
    const barHeight = m.bar?.height ?? 0;
    if (barHeight === 0) continue;

    expect(m.bar, `${label} renders the contact bar`).not.toBeNull();
    expect(m.barPosition, `${label} bar is fixed`).toBe("fixed");
    expect(bottom(m.heading!), `${label} h1 above the bar`).toBeLessThanOrEqual(
      m.bar!.y,
    );

    // A hero CTA that is on screen must finish 8 px above the bar and be the
    // thing a finger hits at its own centre.
    const ctaOnScreen = m.cta !== null && m.cta.y < LANDSCAPE.height;
    if (ctaOnScreen) {
      expect(
        bottom(m.cta!),
        `${label} "${m.ctaText}" ends ≥${BAR_AIR}px above the bar`,
      ).toBeLessThanOrEqual(m.bar!.y - BAR_AIR);
      expect(
        m.hit?.inside,
        `${label} "${m.ctaText}" hit-test at its centre (${m.hit?.point.y}px) returns the CTA, saw ${m.hit?.node}`,
      ).toBe(true);
    }
  }

  // The two templates whose defect was the heading must carry a CTA clearing
  // the bar too once the hero is compressed. R-835: on "/" the bar is
  // suppressed while the lead offer is visible, so the CTA only has to fit
  // the viewport; /products/aegis-waf/ keeps the bar-clearance contract.
  for (const path of HEADING_TEMPLATES) {
    await page.goto(`${path}?cb=r345-landscape-cta`);
    await page.evaluate(() => document.fonts.ready);
    if (path === "/") {
      await page
        .waitForFunction(
          () => document.documentElement.hasAttribute("data-hero-cta"),
          null,
          { timeout: 4000 },
        )
        .catch(() => {});
    }
    const m = await measure(page);
    if (path === "/" && m.heroCtaVisible) {
      expect(
        bottom(m.cta!),
        `${path} offer CTA inside the viewport`,
      ).toBeLessThanOrEqual(LANDSCAPE.height);
      continue;
    }
    if (m.cta && m.cta.y < LANDSCAPE.height) {
      expect(
        bottom(m.cta),
        `${path} hero CTA above the bar`,
      ).toBeLessThanOrEqual(m.bar!.y - BAR_AIR);
    }
  }
});

test("portrait keeps the pre-fix hero geometry", async ({ page }) => {
  test.setTimeout(120_000);
  // Measured on 64c061ed before the fix (and re-read live): these numbers are
  // the contract that the short-landscape rule changed nothing here.
  const expected = [
    {
      // R-564: the h1 box is preserved verbatim (169/354, font-size 44.8) —
      // nothing above it changed. Only the CTA rect moves, because the R-345
      // pin recorded a control that ended 32 px below an 844 px viewport
      // (802/876). The space now comes out of the headline's bottom margin, the
      // description leading and the gaps below it, so the CTA ends at 833 and
      // the row still proves one column and scroll == client == inner. Owner
      // decision 2026-12-14: keep the h1 geometry, amend the CTA numbers.
      path: "/",
      heading: { top: 169, bottom: 354 },
      fontSize: 44.8,
      // R-831 note: the R-564 numbers stand. A local Chromium with different
      // font metrics reads this CTA at 743/817 (production measures the
      // same), but the gate's browser measures 759/833 — keep the gate's
      // values, they are the release contract.
      // R-835 note: the measured CTA is now the lead offer's button (the old
      // readiness button is a demoted text link far below). Re-measured on
      // this export: 500/574. The h1 rows above are untouched.
      // R-837 note: the hero description moved between the H1 and the offer
      // (Content §1 order), so the CTA sits lower again. Re-measured on this
      // export: 657/731. The h1 rows (169/354) are untouched.
      // Rings release (visual look, item 5): 24px under the intro and 16px
      // under the price note move the CTA down 40px (657/731 -> 697/771).
      // Site alignment (finding 5.1): the hero paragraph dropped "across
      // Upstate South Carolina" (the service area is said twice elsewhere),
      // which shortens it one line at 390 — CTA re-measured 676/750.
      cta: { top: 676, bottom: 750 },
    },
    {
      // R-531 phone leg moved this row on purpose: the trail now wraps instead
      // of ellipsising, and "Cybersecurity Services" takes a second line at
      // 390 (trail 109-160), so the whole hero sits 30 px lower and the trail
      // itself is no longer clipped. Re-measured on the cf89e93 export, not on
      // a dev server. The portrait rubric this test guards is unchanged: h1
      // font-size, one column, and scroll == client == inner.
      path: "/services/cybersecurity-services/",
      // Service template (rollout): re-measured on the shared band; Batch 2
      // compacted the band breadcrumb to one line, moving the heading up.
      heading: { top: 225, bottom: 296 },
      fontSize: 34,
      cta: { top: 570, bottom: 624 },
    },
    {
      path: "/products/aegis-dns/",
      // Batch 2: the product heroes moved onto the shared opening band —
      // 34px heading; the one-line band breadcrumb moved everything up.
      heading: { top: 188, bottom: 223 },
      fontSize: 34,
      cta: { top: 417, bottom: 489 },
    },
  ];

  await page.setViewportSize({ width: 390, height: 844 });
  for (const row of expected) {
    await page.goto(`${row.path}?cb=r345-portrait`);
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    const label = `${row.path} at 390x844`;
    expect(Math.round(m.heading!.y), `${label} h1 top`).toBe(row.heading.top);
    expect(Math.round(bottom(m.heading!)), `${label} h1 bottom`).toBe(
      row.heading.bottom,
    );
    expect(m.headingFontSize, `${label} h1 font-size`).toBeCloseTo(
      row.fontSize,
      1,
    );
    expect(Math.round(m.cta!.y), `${label} CTA top`).toBe(row.cta.top);
    expect(Math.round(bottom(m.cta!)), `${label} CTA bottom`).toBe(
      row.cta.bottom,
    );
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 390,
      client: 390,
      inner: 390,
    });
  }
});

test("desktop keeps the pre-fix hero geometry", async ({ page }) => {
  test.setTimeout(120_000);
  const expected = [
    {
      // R-831: the revenue-launch headline ("Senior security and IT help /
      // for Upstate SC businesses.") wraps one line taller at 1440 than the
      // old copy, so the h1 box and the CTA below it moved down 62 px. The
      // pin was also stale before R-831 (production measured 338/673-725);
      // re-measured on this export: 400 and 735-787.
      // R-835: the measured CTA is now the lead offer's button, directly
      // under the h1; the old readiness button is a demoted text link below
      // the AI choices row. Re-measured on this export: 529/580. The h1 rows
      // (151/400) are the R-831 contract and are untouched.
      // R-837: the hero description moved between the H1 and the offer, so
      // the CTA sits lower. Re-measured on this export: 673/724. The h1 rows
      // (151/400) remain the R-831 contract.
      path: "/",
      heading: { top: 151, bottom: 400 },
      fontSize: 60.48,
      // Rings release (visual look, item 5): 24px under the intro and 16px
      // under the price note move the offer CTA down 40px (673/724 ->
      // 713/764). Re-measured on this export; the h1 rows are untouched.
      cta: { top: 713, bottom: 764 },
    },
    {
      path: "/services/cybersecurity-services/",
      // Service template (rollout): re-measured on the shared band; Batch 2
      // compacted the band breadcrumb (one line), everything up ~5px.
      heading: { top: 208, bottom: 334 },
      fontSize: 60,
      cta: { top: 620, bottom: 675 },
    },
    {
      path: "/products/aegis-dns/",
      // Batch 2: band hero, measured on the export.
      heading: { top: 208, bottom: 271 },
      fontSize: 60,
      cta: { top: 494, bottom: 567 },
    },
  ];

  await page.setViewportSize({ width: 1440, height: 900 });
  for (const row of expected) {
    await page.goto(`${row.path}?cb=r345-desktop`);
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    const label = `${row.path} at 1440x900`;
    expect(Math.round(m.heading!.y), `${label} h1 top`).toBe(row.heading.top);
    expect(Math.round(bottom(m.heading!)), `${label} h1 bottom`).toBe(
      row.heading.bottom,
    );
    expect(m.headingFontSize, `${label} h1 font-size`).toBeCloseTo(
      row.fontSize,
      1,
    );
    expect(Math.round(m.cta!.y), `${label} CTA top`).toBe(row.cta.top);
    expect(Math.round(bottom(m.cta!)), `${label} CTA bottom`).toBe(
      row.cta.bottom,
    );
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 1440,
      client: 1440,
      inner: 1440,
    });
  }
});
