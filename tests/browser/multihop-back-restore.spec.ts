import { expect, test, type Page } from "@playwright/test";

// R-782 multi-hop Back. A Research receipt reported that restoration fails from
// the second popstate onward in one document and that a Back onto a fragment
// entry keeps #scope and lands at another entry's offset. It does not reproduce on
// a real journey: the cells in that receipt were produced by Playwright's pointer
// click, which scrolls the target into view *before* the press is delivered, so
// the position the probe measured as the departure was never the visitor's — the
// site's own recorder had already stored the pre-click scroll (measured 704,
// stored 1500 for the same entry).
//
// This spec therefore walks the chain the way the site defines a departure:
// mouse-wheel input to place the visitor, in-page activation of the link (no
// scroll-into-view), the offset read immediately before each click, and every
// landing graded at settle — two equal readings at least 250 ms apart (R-779).
//
// What it pins: every Back returns the exact entry (pathname and hash) and a
// non-fragment entry settles within 24 px of its recorded departure; a route entry
// that carries a fragment keeps its hash (R-751's contract for that family — the
// hash-dropping contract belongs to same-document in-page anchor entries, which
// tests/browser/fragment-back-restore.spec.ts covers). The rapid phase fires two
// Backs 150 ms apart, which is what a visitor double-tapping Back does.

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

const HOP_TOLERANCE = 24;

type Hop = { selector: string; pathname: string; hash: string };

const CHAIN: Hop[] = [
  { selector: 'a.service-card[href="/services/hipaa-security-assessment/#scope"]', pathname: "/services/hipaa-security-assessment/", hash: "#scope" },
  { selector: 'main a[href="/company-facts/"]', pathname: "/company-facts/", hash: "" },
  { selector: 'main a[href="/privacy/"]', pathname: "/privacy/", hash: "" },
  { selector: 'a.header-cta[href="/contact/#brief"]', pathname: "/contact/", hash: "#brief" },
];

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function settle(page: Page, timeoutMs = 8000) {
  const started = Date.now();
  let previous = await scrollY(page);
  while (Date.now() - started < timeoutMs) {
    await page.waitForTimeout(260);
    const current = await scrollY(page);
    if (current === previous) return current;
    previous = current;
  }
  return previous;
}

// A real wheel scroll, so the site records the position as the visitor's own
// (R-724: only wheel, touch and scroll keys move the remembered offset).
async function wheelTo(page: Page, width: number, height: number, target: number) {
  await page.mouse.move(Math.round(width / 2), Math.round(height / 2));
  for (let guard = 0; guard < 40; guard += 1) {
    const current = await scrollY(page);
    if (current >= target) break;
    await page.mouse.wheel(0, Math.min(300, target - current + 20));
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(450);
}

async function activate(page: Page, selector: string) {
  const ok = await page.evaluate((sel) => {
    const element = document.querySelector(sel) as HTMLElement | null;
    if (!element) return false;
    element.click();
    return true;
  }, selector);
  expect(ok, `in-body control ${selector} exists`).toBe(true);
}

test.describe("R-782 multi-hop Back restoration", () => {
  for (const { width, height } of WIDTHS) {
    test(`the fourth Back still restores its entry at ${width}px`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width, height });

      await page.goto("/services/?cb=r782-multihop", { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await wheelTo(page, width, height, 1500);

      // Five entries: /services/, then one per hop. departures[i] is the position
      // the visitor held on entry i when they left it.
      const entries = [
        { pathname: "/services/", hash: "" },
        ...CHAIN.map((hop) => ({ pathname: hop.pathname, hash: hop.hash })),
      ];
      const departures: number[] = [];
      for (const hop of CHAIN) {
        departures.push(await scrollY(page));
        await activate(page, hop.selector);
        await page.waitForURL((url) => url.pathname === hop.pathname, { timeout: 25_000 });
        await page.waitForTimeout(900);
        expect(await page.evaluate(() => window.location.hash), `${hop.pathname} carries its fragment`).toBe(hop.hash);
        // Place the visitor again before the next click, exactly as a reader
        // moving down the page would; the hipaa entry is already placed by its
        // own anchor, which the site records as the visitor's position.
        if (hop.hash === "") await wheelTo(page, width, height, width < 600 ? 1500 : 1600);
      }

      // A guard that passed with every departure at the top would assert nothing:
      // pin that each entry was left from a real reading.
      expect(departures[0], "the /services/ departure is a scrolled reading").toBeGreaterThan(1000);
      for (const index of [1, 2, 3]) {
        expect(
          departures[index],
          `the entry ${entries[index].pathname} departure is a scrolled reading`,
        ).toBeGreaterThan(200);
      }

      for (let hop = 1; hop <= CHAIN.length; hop += 1) {
        // entries[4-hop] is the entry that Back hop lands on; departures[4-hop] is
        // the position the visitor held there when they left it.
        const index = entries.length - 1 - hop;
        const returning = entries[index];
        const departure = departures[index];
        await page.goBack();
        await page.waitForTimeout(150);
        const settled = await settle(page);
        const where = await page.evaluate(() => ({ path: window.location.pathname, hash: window.location.hash }));
        expect(where.path, `Back ${hop} returns the exact entry`).toBe(returning.pathname);
        expect(where.hash, `Back ${hop} keeps the entry's fragment`).toBe(returning.hash);
        expect(
          Math.abs(settled - departure),
          `Back ${hop} to ${returning.pathname}: recorded ${departure}, settled ${settled}`,
        ).toBeLessThanOrEqual(HOP_TOLERANCE);
      }

      // Rapid phase: a visitor double-tapping Back leaves two traversals in flight
      // and the second restore must still land on its own entry.
      for (const hop of CHAIN) {
        await page.goForward();
        await page.waitForURL((url) => url.pathname === hop.pathname, { timeout: 25_000 });
        await page.waitForTimeout(500);
      }
      await page.evaluate(() => history.back());
      await page.waitForTimeout(150);
      await page.evaluate(() => history.back());
      const rapidSettled = await settle(page);
      const rapidWhere = await page.evaluate(() => ({ path: window.location.pathname, hash: window.location.hash }));
      expect(rapidWhere.path, "the second of two quick Backs returns the company-facts entry").toBe("/company-facts/");
      expect(
        Math.abs(rapidSettled - departures[2]),
        `rapid Back settles on the recorded departure: recorded ${departures[2]}, settled ${rapidSettled}`,
      ).toBeLessThanOrEqual(HOP_TOLERANCE);
    });
  }
});
