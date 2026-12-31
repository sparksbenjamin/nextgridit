import { expect, test } from "@playwright/test";

// R-366: at 320×568 normal text the fixed 55 px .mobile-contact-bar (top 513)
// covered the trailing product-hero actions, so their centres resolved to the
// bar's own "Book a consultation":
//   aegis-dns       "Ask to be told when it ships"  503–547 (centre 525)
//   aegis-api-mcp   "All NextGridIT products"       494–538 (centre 516)
//   aegis-ai-dlp    "All NextGridIT products"       517–561 (centre 539)
//   exploit-detections "All NextGridIT products"    503–547 (centre 525)
// The shared short-portrait rule now trims the product hero's top spacing and
// type for PageIntro pages, so the whole intro — including those links — ends
// above the bar. 390×844 is untouched.

const PRODUCTS = [
  "/products/aegis-waf/",
  "/products/aegis-ssh-mcp/",
  "/products/aegis-dns/",
  "/products/aegis-api-mcp/",
  "/products/aegis-ai-dlp/",
  "/products/dns-blocking/",
  "/products/exposure-intelligence/",
  "/products/exploit-detections/",
];

// 390×844 h1/CTA boxes measured on 9962082 before this fix; the rule is scoped
// to max-height 640px, so these must be identical.
const PINS_390: Record<string, { h1: [number, number]; cta: [number, number] }> = {
  // Row F (2026-12-29): the aegis-dns hero description is one line longer
  // ("the limits are in the tool, not the prompt"), so its CTA moved
  // 367/418 -> 397/448 — same box as ai-dlp/exploit-detections, still clear
  // of the bar. Re-measured on this export.
  // Batch 2: the product heroes moved onto the shared opening band; the
  // dns hero's CTA re-measured 422/474 — same rhythm as the other band
  // heroes, still clear of the bar.
  "/products/aegis-dns/": { h1: [188, 223], cta: [417, 471] },
  // Row F (2026-12-29): the aegis-api-mcp hero description is one line
  // longer (enforcement clause); CTA re-measured 367/418 — same box the
  // dns hero had before its row-F re-measure — still clear of the bar.
  // Batch 2: band hero — description wraps one line longer.
  "/products/aegis-api-mcp/": { h1: [211, 246], cta: [385, 439] },
  "/products/aegis-ai-dlp/": { h1: [188, 223], cta: [445, 499] },
  "/products/exploit-detections/": { h1: [188, 223], cta: [389, 444] },
  "/products/dns-blocking/": { h1: [188, 223], cta: [334, 389] },
  "/products/exposure-intelligence/": { h1: [188, 223], cta: [307, 361] },
};

type Box = { y: number; height: number };

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const bar = document.querySelector(".mobile-contact-bar");
    const barRect = bar ? bar.getBoundingClientRect() : null;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { y: r.y, height: r.height, x: r.x, width: r.width };
    };
    const main = document.querySelector("main")!;
    const actions = Array.from(main.querySelectorAll("a, button"))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          r.top < window.innerHeight &&
          !el.closest(".mobile-contact-bar")
        );
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(
          Math.round(r.x + r.width / 2),
          Math.round(r.y + r.height / 2),
        );
        return {
          text: (el.textContent ?? "").trim().slice(0, 32),
          box: rect(el),
          centreY: Math.round(r.y + r.height / 2),
          selfHit: !!hit && el.contains(hit),
          inBar: !!hit?.closest?.(".mobile-contact-bar"),
        };
      });
    const heading = document.querySelector("main h1")!;
    // Batch 2 round 1: the band buttons are style-button-primary.
    const cta = document.querySelector(
      "main .button-primary, main .style-button-primary",
    );
    return {
      bar: barRect
        ? { y: barRect.y, height: barRect.height, x: barRect.x }
        : null,
      barPosition: bar ? getComputedStyle(bar).position : null,
      actions,
      heading: rect(heading),
      cta: cta ? rect(cta) : null,
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

const bottom = (b: Box) => b.y + b.height;
const round = (b: Box): [number, number] => [
  Math.round(b.y),
  Math.round(bottom(b)),
];
const near = (actual: number, expected: number) =>
  Math.abs(actual - expected) <= 2;

test("320x568: every visible product-hero action is tappable above the bar", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 320, height: 568 });

  for (const path of PRODUCTS) {
    await page.goto(`${path}?cb=r366-320`);
    await page.evaluate(() => document.fonts.ready);
    // The WAF page's hero brief CTA (data-hero-cta) suppresses the bar via
    // an IntersectionObserver callback that lands shortly after load; let
    // it settle before pinning the bar box.
    await page.waitForTimeout(300);
    const m = await measure(page);
    const label = `${path} at 320x568`;

    expect(m.bar, `${label} bar rendered`).not.toBeNull();
    expect(m.barPosition, `${label} bar fixed`).toBe("fixed");
    // WAF page redesign (2026-12-30): while the hero brief CTA (marked
    // data-hero-cta) is on screen the bar is suppressed — display: none,
    // a 0x0 box at y 0. Only the WAF page carries the marker today.
    const expectedBarTop = path === "/products/aegis-waf/" ? 0 : 513;
    expect(Math.round(m.bar!.y), `${label} bar top`).toBe(expectedBarTop);
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 320,
      client: 320,
      inner: 320,
    });

    for (const action of m.actions) {
      // The acceptance is a tap that reaches the link: either the centre
      // self-hits, or the control finishes at least 8 px above the bar.
      const clearsBar = bottom(action.box) <= m.bar!.y - 8;
      expect(
        action.selfHit || clearsBar,
        `${label} "${action.text}" ${JSON.stringify(round(action.box))} centre ${action.centreY} ` +
          `selfHit ${action.selfHit} inBar ${action.inBar} bar ${Math.round(m.bar!.y)}`,
      ).toBe(true);
    }
  }
});

test("390x844: product hero geometry is unchanged and nothing reaches the bar", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const path of PRODUCTS) {
    await page.goto(`${path}?cb=r366-390`);
    await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    const label = `${path} at 390x844`;

    expect(m.widths, `${label} width equality`).toEqual({
      scroll: 390,
      client: 390,
      inner: 390,
    });
    for (const action of m.actions) {
      expect(
        action.inBar,
        `${label} "${action.text}" centre must not resolve into the bar`,
      ).toBe(false);
    }

    const pin = PINS_390[path];
    if (pin) {
      const h1 = round(m.heading);
      const cta = round(m.cta!);
      expect(
        near(h1[0], pin.h1[0]) && near(h1[1], pin.h1[1]),
        `${label} h1 box unchanged (${h1} vs ${pin.h1})`,
      ).toBe(true);
      expect(
        near(cta[0], pin.cta[0]) && near(cta[1], pin.cta[1]),
        `${label} CTA box unchanged (${cta} vs ${pin.cta})`,
      ).toBe(true);
    }
  }
});
