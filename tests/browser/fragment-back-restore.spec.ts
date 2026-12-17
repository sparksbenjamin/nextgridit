import { expect, test, type Page } from "@playwright/test";

// R-751: a Back that returns to a fragment entry restored the URL hash and then
// left the visitor at scrollY 0 — 12 of 12 fragment-entry cells at both widths,
// while the identical sequence from a plain scrolled position restored exactly.
// The fragment short-circuited the restore in SoftNavigationReset, so nothing
// positioned the entry (R-724 owns restoration outright, scrollRestoration is
// "manual"), and the address bar pointed at a section the viewport had left.
//
// Graded per template family, at both widths, twice >= 5 s apart: after the hop
// and Back, |scrollY - departure| <= 24 at 600 ms *and* the hash survives.
//
// Note on timing: the fragment jump itself is a smooth scroll on these tall
// pages and is still travelling ~700 ms after load (a guide moves another ~700 px
// between 700 ms and 1.5 s), so the departure offset is only meaningful once the
// page has stopped — the helper below waits for two agreeing readings first.

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

const FRAGMENTS = [
  { path: "/products/aegis-waf/", anchor: "#get-started", family: "product" },
  { path: "/services/cybersecurity-services/", anchor: "#investment", family: "service" },
  {
    path: "/guides/hipaa-security-assessment-checklist/",
    anchor: "#the-risk-analysis-requirement",
    family: "guide",
  },
  {
    path: "/resources/policy-starter-kit/ai-acceptable-use-policy/",
    anchor: "#approved-uses",
    family: "policy kit",
  },
] as const;

async function scrollY(page: Page) {
  return page.evaluate(() => Math.round(window.scrollY));
}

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

// Activate a real in-body link from the page: evaluate().click() rather than a
// pointer click, because Playwright scrolls the target into view first and that
// would change the departure offset.
async function hop(page: Page) {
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

for (const { width, height } of WIDTHS) {
  test(`Back to a fragment entry restores hash and offset at ${width}px`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width, height });

    for (const pass of [1, 2]) {
      for (const frag of FRAGMENTS) {
        await page.goto(`${frag.path}?cb=r751#${frag.anchor.slice(1)}`, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        const before = await waitForScrollStable(page);
        expect(before, `${frag.path}${frag.anchor} lands on the anchor`).toBeGreaterThan(200);
        expect(await page.evaluate(() => location.hash), "hash before the hop").toBe(
          frag.anchor,
        );

        await hop(page);
        await page.evaluate(() => history.back());
        await page.waitForTimeout(600);
        const after = await scrollY(page);
        const hash = await page.evaluate(() => location.hash);

        expect(
          Math.abs(after - before),
          `${frag.family} ${frag.path}${frag.anchor} run ${pass}: before ${before}, after ${after}`,
        ).toBeLessThanOrEqual(24);
        expect(hash, `${frag.family} run ${pass}: hash survives Back`).toBe(frag.anchor);

        // Forward after the same sequence starts at the top (R-708/R-724).
        await page.evaluate(() => history.forward());
        await page.waitForTimeout(600);
        expect(await scrollY(page), `forward after ${frag.path} run ${pass}`).toBe(0);
      }
      if (pass === 1) await page.waitForTimeout(5000);
    }
  });

  test(`the fragment is what fails, not the restore path, at ${width}px`, async ({ page }) => {
    // Same page, same offset, no hash in the entry: this already restored exactly
    // before R-751 and must keep doing so.
    await page.setViewportSize({ width, height });
    for (const frag of [FRAGMENTS[0], FRAGMENTS[2]]) {
      await page.goto(`${frag.path}?cb=r751-control`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() =>
        window.scrollTo(0, Math.round(document.body.scrollHeight / 2)),
      );
      const before = await waitForScrollStable(page);
      await hop(page);
      await page.evaluate(() => history.back());
      await page.waitForTimeout(600);
      const after = await scrollY(page);
      expect(
        Math.abs(after - before),
        `no-hash control ${frag.path} at ${width}: before ${before}, after ${after}`,
      ).toBeLessThanOrEqual(24);
    }
  });
}
