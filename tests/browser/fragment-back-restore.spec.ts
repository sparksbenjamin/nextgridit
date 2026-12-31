import { expect, test, type Page } from "@playwright/test";

// R-751 covers three journeys, all of them "the visitor comes back and the page is
// not where they left it":
//
//  1. Route entries that carry a fragment. Back used to restore the hash and land
//     at scrollY 0, because the fragment short-circuited the restore before the
//     navigation intent was read.
//  2. Same-document fragment entries: clicking the page's own in-page anchor makes
//     a history entry of its own; Back must return to the offset the visitor was
//     reading and drop the hash, and Forward must put the anchor back.
//  3. Plain-anchor journeys: a real document navigation (not client-side routing)
//     and then Back. This one regressed while the restore loop held
//     history.scrollRestoration at "manual" for the whole document lifetime, which
//     also suppresses the browser's native cross-document restore.
//
// Timing note used by every cell below: the fragment jump is itself a smooth
// scroll on these tall pages and is still travelling ~700 ms after load, so the
// departure offset is only meaningful once two consecutive readings agree.
// Controls are activated in-page (evaluate().click()): Playwright's pointer click
// scrolls the target into view first, which moves the document before the press
// is even delivered and would corrupt the departure offset.

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

const ROUTE_FRAGMENTS = [
  { path: "/products/aegis-waf/", anchor: "#get-started" },
  { path: "/services/cybersecurity-services/", anchor: "#investment" },
  {
    path: "/guides/hipaa-security-assessment-checklist/",
    anchor: "#the-risk-analysis-requirement",
  },
  {
    path: "/resources/policy-starter-kit/ai-acceptable-use-policy/",
    anchor: "#approved-uses",
  },
] as const;

const HASH_ENTRIES = [
  { path: "/products/aegis-waf/", anchor: "#get-started" },
  {
    path: "/guides/hipaa-security-assessment-checklist/",
    anchor: "#the-risk-analysis-requirement",
  },
] as const;

const HARD_LOADS = [
  { path: "/products/aegis-waf/", to: "/case-studies/" },
  { path: "/products/aegis-waf/", to: "/services/" },
] as const;

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const hashOf = (page: Page) => page.evaluate(() => window.location.hash);

async function waitForScrollStable(page: Page, timeoutMs = 6000) {
  const started = Date.now();
  let last = -1;
  while (Date.now() - started < timeoutMs) {
    const y = await scrollY(page);
    if (y === last) return y;
    last = y;
    await page.waitForTimeout(250);
  }
  return last;
}

async function clickInPage(page: Page, selector: string) {
  const ok = await page.evaluate((sel) => {
    const pick = document.querySelector(sel) as HTMLElement | null;
    if (!pick) return false;
    pick.click();
    return true;
  }, selector);
  expect(ok, `in-page control ${selector} exists`).toBe(true);
}

async function hopToAnotherRoute(page: Page) {
  const from = await page.evaluate(() => location.pathname);
  const href = await page.evaluate(() => {
    // A different route, never a same-page #anchor: that would not create a
    // history entry we can go Back to.
    const links = [...document.querySelectorAll<HTMLAnchorElement>("main a[href^='/']")].filter(
      (a) => new URL(a.href).pathname !== location.pathname,
    );
    const visible = (a: Element) => {
      const r = a.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top > 0 && r.bottom < window.innerHeight;
    };
    const pick = links.find(visible) ?? links[0];
    if (!pick) return null;
    pick.setAttribute("data-r751-hop", "1");
    return pick.getAttribute("href");
  });
  expect(href, "an in-body link to another route exists").not.toBeNull();
  await page.evaluate(() =>
    (document.querySelector("[data-r751-hop='1']") as HTMLElement).click(),
  );
  await page.waitForFunction((previous) => location.pathname !== previous, from, {
    timeout: 20000,
  });
  await page.waitForTimeout(900);
}

test.describe("R-751 back restoration", () => {
  for (const { width, height } of WIDTHS) {
    test(`route entries with a fragment keep hash and offset at ${width}px`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height });
      for (const frag of ROUTE_FRAGMENTS) {
        await page.goto(`${frag.path}?cb=r751-route#${frag.anchor.slice(1)}`, {
          waitUntil: "load",
        });
        await page.evaluate(() => document.fonts.ready);
        const before = await waitForScrollStable(page);
        expect(before, `${frag.path}${frag.anchor} lands on the anchor`).toBeGreaterThan(200);
        expect(await hashOf(page), "hash before the hop").toBe(frag.anchor);

        await hopToAnotherRoute(page);
        await page.evaluate(() => history.back());
        // Fixed-wait audit: poll the restore instead of one read after a
        // fixed 600 ms — same tolerance, bounded wait.
        await expect
          .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
            timeout: 5000,
            message: `${frag.path}${frag.anchor} at ${width}: restore to before=${before}`,
          })
          .toBeCloseTo(before, 0);
        expect(
          Math.abs((await scrollY(page)) - before),
          `${frag.path}${frag.anchor} at ${width}: before ${before}`,
        ).toBeLessThanOrEqual(24);
        expect(await hashOf(page), `${frag.path}${frag.anchor} hash survives`).toBe(frag.anchor);

        // Forward after the same sequence starts at the top (R-708/R-724).
        await page.evaluate(() => history.forward());
        await expect
          .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
            timeout: 5000,
            message: `forward after ${frag.path} starts at the top`,
          })
          .toBe(0);
      }
    });

    test(`in-page anchor entries restore the reading offset at ${width}px`, async ({
      page,
    }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width, height });
      for (const carrier of HASH_ENTRIES) {
        for (const y0 of [0, 1200]) {
          await page.goto(`${carrier.path}?cb=r751-hash`, { waitUntil: "load" });
          await page.evaluate(() => document.fonts.ready);
          if (y0 > 0) await page.evaluate((y) => window.scrollTo(0, y), y0);
          const before = await waitForScrollStable(page);
          expect(await hashOf(page), "no fragment before the click").toBe("");

          await clickInPage(page, `a[href="${carrier.anchor}"]`);
          await page.waitForTimeout(900);
          expect(await hashOf(page), `${carrier.path} anchor applied`).toBe(carrier.anchor);
          expect(await scrollY(page), `${carrier.path} moved to the anchor`).toBeGreaterThan(
            before,
          );

          await page.evaluate(() => history.back());
          await expect
            .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
              timeout: 5000,
              message: `${carrier.path} y0=${y0} at ${width}: restore to before=${before}`,
            })
            .toBeCloseTo(before, 0);
          expect(
            Math.abs((await scrollY(page)) - before),
            `${carrier.path} y0=${y0} at ${width}: before ${before}`,
          ).toBeLessThanOrEqual(24);
          expect(await hashOf(page), `${carrier.path} y0=${y0} hash dropped`).toBe("");

          // Forward puts the anchor and its hash back.
          await page.evaluate(() => history.forward());
          await page.waitForTimeout(700);
          expect(await hashOf(page), `${carrier.path} y0=${y0} forward hash`).toBe(
            carrier.anchor,
          );
          const forwardY = await scrollY(page);
          expect(
            forwardY,
            `${carrier.path} y0=${y0} forward lands on the anchor (was ${forwardY})`,
          ).toBeGreaterThan(200);
        }
      }
    });

    test(`a plain document navigation still restores on Back at ${width}px`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height });
      for (const cell of HARD_LOADS) {
        await page.goto(`${cell.path}?cb=r751-hard`, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.mouse.move(width / 2, height / 2);
        for (let i = 0; i < 5; i += 1) {
          await page.mouse.wheel(0, 400);
          await page.waitForTimeout(70);
        }
        const y0 = await waitForScrollStable(page);
        expect(y0, `${cell.path} scrolled past 1600`).toBeGreaterThanOrEqual(1600);

        // A real document navigation, not the client-side router.
        await Promise.all([
          page.waitForNavigation({ waitUntil: "load", timeout: 30000 }),
          page.evaluate((to) => window.location.assign(to), cell.to),
        ]);
        await page.waitForTimeout(500);

        // Gate fix (c7b0e6f): the bare evaluate raced the navigation it
        // triggered — "Execution context was destroyed". Drive the back()
        // together with the navigation wait so the context settles before
        // the next evaluate. Assertions unchanged.
        await Promise.all([
          page.waitForNavigation({ waitUntil: "load", timeout: 30000 }).catch(
            () => {},
          ),
          page.evaluate(() => history.back()),
        ]);
        await expect
          .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
            timeout: 5000,
            message: `${cell.path} -> ${cell.to} at ${width}: Back restores departure ${y0}`,
          })
          .toBeCloseTo(y0, 0);
        const after = await scrollY(page);
        expect(
          Math.abs(after - y0),
          `${cell.path} -> ${cell.to} at ${width}: departure ${y0}, after Back ${after}`,
        ).toBeLessThanOrEqual(24);
      }
    });

    test(`the no-fragment and #brief controls stay exact at ${width}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height });

      // Same page, same offset, no fragment: this already restored before R-751.
      for (const carrier of [ROUTE_FRAGMENTS[0], ROUTE_FRAGMENTS[2]]) {
        await page.goto(`${carrier.path}?cb=r751-control`, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() =>
          window.scrollTo(0, Math.round(document.body.scrollHeight / 2)),
        );
        const before = await waitForScrollStable(page);
        await hopToAnotherRoute(page);
        await page.evaluate(() => history.back());
        await expect
          .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
            timeout: 5000,
            message: `no-fragment control ${carrier.path} at ${width}: restore to before=${before}`,
          })
          .toBeCloseTo(before, 0);
        expect(
          Math.abs((await scrollY(page)) - before),
          `no-fragment control ${carrier.path} at ${width}`,
        ).toBeLessThanOrEqual(24);
      }

      // /contact/#brief is the fragment entry that already worked.
      await page.goto("/contact/?cb=r751-brief#brief", { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const before = await waitForScrollStable(page);
      await hopToAnotherRoute(page);
      await page.evaluate(() => history.back());
      await expect
        .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
          timeout: 5000,
          message: `/contact/#brief at ${width}: restore to before=${before}`,
        })
        .toBeCloseTo(before, 0);
      expect(await hashOf(page), "/contact/#brief hash survives").toBe("#brief");
      expect(
        Math.abs((await scrollY(page)) - before),
        `/contact/#brief at ${width}: before ${before}`,
      ).toBeLessThanOrEqual(24);
    });

    test(`an InPageJumpLink entry restores on Back at ${width}px`, async ({ page }) => {
      // /products/aegis-dns/ is the only page using InPageJumpLink: its onClick
      // preventDefault()s, scrollIntoViews and calls history.pushState, so the
      // click fires NO hashchange and NO popstate. The entry can only be seen by
      // the history write itself, which is why this carrier is graded separately
      // from the native fragment ones.
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height });
      await page.goto("/products/aegis-dns/?cb=r751-dns", { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, 1200));
      const y0 = await waitForScrollStable(page);
      expect(y0, "departure offset").toBeGreaterThan(200);

      const shape = await page.evaluate(() => {
        const events: string[] = [];
        window.addEventListener("hashchange", () => events.push("hashchange"), { once: true });
        window.addEventListener("popstate", () => events.push("popstate"), { once: true });
        (window as unknown as { __r751events: string[] }).__r751events = events;
        const lengthBefore = history.length;
        const link = document.querySelector<HTMLAnchorElement>('a[href="#quick-start"]');
        if (!link) return { found: false, lengthBefore };
        link.click();
        return { found: true, lengthBefore };
      });
      expect(shape.found, "the page's own #quick-start control").toBe(true);
      await page.waitForTimeout(900);

      const clicked = await page.evaluate(() => ({
        y: Math.round(window.scrollY),
        hash: window.location.hash,
        length: history.length,
        events: (window as unknown as { __r751events: string[] }).__r751events,
      }));
      expect(clicked.hash, "the control writes the fragment").toBe("#quick-start");
      expect(clicked.length - shape.lengthBefore, "one history entry, no reload").toBe(1);
      expect(clicked.events, "pushState fires no fragment event").toEqual([]);
      expect(clicked.y, "the control lands on the anchor").toBeGreaterThan(y0);

      await page.evaluate(() => history.back());
      await expect
        .poll(async () => {
            const a = await scrollY(page);
            await page.waitForTimeout(250);
            const b = await scrollY(page);
            return a === b ? b : Number.NaN;
          }, {
          timeout: 5000,
          message: `InPageJumpLink Back at ${width}: restore to departure ${y0}`,
        })
        .toBeCloseTo(y0, 0);
      expect(await hashOf(page), "Back drops the fragment").toBe("");
      expect(
        Math.abs((await scrollY(page)) - y0),
        `InPageJumpLink Back at ${width}: departure ${y0}`,
      ).toBeLessThanOrEqual(24);

      // Forward re-enters the fragment entry: the hash comes back and the target
      // section is on screen. Native fragment scrolling is not pixel-exact on this
      // page after a traversal (up to ~620 px of drift has been measured), so the
      // assertion is that the visitor is shown the section, not its exact top.
      await page.evaluate(() => history.forward());
      await page.waitForTimeout(700);
      expect(await hashOf(page), "Forward restores #quick-start").toBe("#quick-start");
      const target = await page.evaluate(() => {
        const el = document.getElementById("quick-start");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), viewport: window.innerHeight };
      });
      expect(target, "#quick-start exists").not.toBeNull();
      expect(
        target!.top,
        `Forward shows the target section (top ${target!.top} of ${target!.viewport})`,
      ).toBeLessThan(target!.viewport);
    });
  }
});
