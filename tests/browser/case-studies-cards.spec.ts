import { expect, test } from "@playwright/test";

// R-382: the /case-studies/ hub rendered four inline sections with no card
// links, no /case-studies/<slug>/ pages and no CollectionPage/ItemList. The hub
// now carries a visible card index (one card per study), the four study pages,
// and CollectionPage + ItemList whose numberOfItems equals the card count. The
// inline sections keep their #slug ids, so older deep links still land.
//
// R-384: /project-fit/ names Claude, OpenAI and Grok, so it now carries the same
// no-partnership caveat /faq/ uses.

const STUDY_SLUGS = [
  "msp-transition",
  "vendor-lockout-recovery",
  "m365-admin-reset",
  "aegis-dns-policy-enforcement",
];

test("case-studies hub: cards == schema numberOfItems == study pages", async ({
  page,
  request,
}) => {
  await page.goto("/case-studies/?cb=r382-spec");
  await page.evaluate(() => document.fonts.ready);

  const cards = page.locator("main [data-case-study-card]");
  await expect(cards).toHaveCount(STUDY_SLUGS.length);

  // Each card links to a distinct study page.
  const hrefs = await cards.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("href")),
  );
  expect(hrefs.sort()).toEqual(
    STUDY_SLUGS.map((slug) => `/case-studies/${slug}/`).sort(),
  );

  // Schema count must match the rendered card count.
  const schema = await page.evaluate(() => {
    const scripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    );
    for (const script of scripts) {
      try {
        const data = JSON.parse(script.textContent || "{}");
        const blocks = Array.isArray(data) ? data : [data];
        for (const block of blocks) {
          if (block?.["@type"] === "CollectionPage") {
            const list = block.mainEntity ?? {};
            return {
              type: "CollectionPage",
              numberOfItems: list.numberOfItems ?? null,
              items: (list.itemListElement ?? []).length,
              urls: (list.itemListElement ?? []).map(
                (item: { item?: string }) => item.item,
              ),
            };
          }
        }
      } catch {
        // ignore malformed blocks; other blocks still count
      }
    }
    return null;
  });
  expect(schema, "CollectionPage JSON-LD present").not.toBeNull();
  expect(schema!.numberOfItems).toBe(STUDY_SLUGS.length);
  expect(schema!.items).toBe(STUDY_SLUGS.length);
  expect(schema!.urls.sort()).toEqual(
    STUDY_SLUGS.map((slug) =>
      `https://www.nextgridit.com/case-studies/${slug}/`,
    ).sort(),
  );

  // Every card target is 200, and its hub anchor still exists.
  for (const slug of STUDY_SLUGS) {
    const res = await request.get(`/case-studies/${slug}/`);
    expect(res.status(), `${slug} page status`).toBe(200);

    const anchor = page.locator(`#${slug}`);
    await expect(anchor, `${slug} hub anchor`).toHaveCount(1);

    await page.goto(`/case-studies/?cb=r382-anchor#${slug}`);
    await page.evaluate(() => document.fonts.ready);
    // Gate fix (35f10ac): the fixed 400 ms wait read the position once
    // and lost the race when the browser's anchor scroll settled late.
    // The wait now depends on the result: the anchor exists, has
    // content, sits inside the viewport, and neither failed to scroll
    // (top far below the fold) nor overshot above the sticky header.
    await expect
      .poll(
        async () =>
          page.evaluate((id) => {
            const el = document.getElementById(id);
            if (!el) return null;
            const box = el.getBoundingClientRect();
            return {
              top: Math.round(box.top),
              inView: box.top < window.innerHeight,
              height: Math.round(box.height),
            };
          }, slug),
        {
          timeout: 5000,
          message: `${slug} anchor scrolled into view`,
        },
      )
      .toEqual(
        expect.objectContaining({
          inView: true,
          height: expect.any(Number),
        }),
      );
    // The poll resolved only on inView: true; now pin the concrete
    // bounds — real content, and top within the sticky-header allowance.
    const landed = await page.evaluate((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const box = el.getBoundingClientRect();
      return { top: box.top, inView: box.top < window.innerHeight, height: box.height };
    }, slug);
    expect(landed, `${slug} anchor target`).not.toBeNull();
    expect(landed!.height, `${slug} anchor has content`).toBeGreaterThan(0);
    expect(landed!.top, `${slug} anchor not overscrolled past the header`).toBeGreaterThanOrEqual(-80);
    expect(landed!.inView, `${slug} anchor scrolled into view`).toBe(true);
  }
});

test("study pages render their claim wording and link back to the hub", async ({
  page,
}) => {
  for (const slug of STUDY_SLUGS) {
    await page.goto(`/case-studies/${slug}/`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(
      page.locator('main a[href="/case-studies/"]').first(),
    ).toBeVisible();
    const text = await page.locator("main").innerText();
    expect(text.length, `${slug} has body copy`).toBeGreaterThan(400);
  }
});
