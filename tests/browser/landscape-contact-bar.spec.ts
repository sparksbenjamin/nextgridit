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
      "main .hero .button-primary, main .button-primary",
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
    return {
      bar: rect(bar),
      barPosition: bar ? getComputedStyle(bar).position : null,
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
    const m = await measure(page);
    const label = `${path} at 844x390`;

    expect(m.bar, `${label} renders the contact bar`).not.toBeNull();
    expect(m.barPosition, `${label} bar is fixed`).toBe("fixed");
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 844,
      client: 844,
      inner: 844,
    });

    // The heading never reaches into the bar band.
    expect(m.heading, `${label} has a heading`).not.toBeNull();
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
  // the bar too once the hero is compressed.
  for (const path of HEADING_TEMPLATES) {
    await page.goto(`${path}?cb=r345-landscape-cta`);
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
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
      // R-831: the CTA drifted up 16 px before R-831 (measured identical on
      // production and on this export: 743/817); the R-831 headline wraps to
      // the same four lines at 390, so the h1 box is unchanged. Re-pointed to
      // the measured values rather than the R-564 numbers.
      cta: { top: 743, bottom: 817 },
    },
    {
      // R-531 phone leg moved this row on purpose: the trail now wraps instead
      // of ellipsising, and "Cybersecurity Services" takes a second line at
      // 390 (trail 109-160), so the whole hero sits 30 px lower and the trail
      // itself is no longer clipped. Re-measured on the cf89e93 export, not on
      // a dev server. The portrait rubric this test guards is unchanged: h1
      // font-size, one column, and scroll == client == inner.
      path: "/services/cybersecurity-services/",
      heading: { top: 221, bottom: 338 },
      fontSize: 36.8,
      cta: { top: 505, bottom: 557 },
    },
    {
      path: "/products/aegis-dns/",
      heading: { top: 191, bottom: 230 },
      fontSize: 36.8,
      cta: { top: 367, bottom: 418 },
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
      path: "/",
      heading: { top: 151, bottom: 400 },
      fontSize: 60.48,
      cta: { top: 735, bottom: 787 },
    },
    {
      path: "/services/cybersecurity-services/",
      heading: { top: 251, bottom: 398 },
      fontSize: 69.12,
      cta: { top: 512, bottom: 564 },
    },
    {
      path: "/products/aegis-dns/",
      heading: { top: 251, bottom: 324 },
      fontSize: 69.12,
      cta: { top: 439, bottom: 491 },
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
