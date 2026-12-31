// This Week's Fix List (fleet-ops/handoffs/weekly-fix-list-2026-12-28.md):
// hub shows the current edition and the archive; each edition is its own
// dated page; latest.json and feed.xml serve the same facts; the sitemap
// carries the hub and editions but not the JSON/RSS files (SEO ruling
// 2026-12-28); the 10-minute insurance check links the $1,500 review on
// every edition.
import { expect, test } from "@playwright/test";

test("the fix-list hub shows the current edition with the standing honesty line", async ({
  page,
}) => {
  await page.goto("/fix-list/?cb=fixlist-2");
  // SEO finding 1 fix: the hub H1 is undated; only the edition page carries
  // the dated H1.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This Week's Fix List",
  );
  await expect(
    page.locator("main"),
    "the honesty line from Content's header",
  ).toContainText(
    "Cut from CISA's list of vulnerabilities already being exploited. We keep only what a small office actually runs.",
  );
  await expect(
    page.getByRole("heading", { name: "If you only do three things this week" }),
  ).toBeVisible();
  // The current edition's items render on the hub.
  await expect(page.locator("main")).toContainText("Apple iPhone and iPad");
  await expect(page.locator("main")).toContainText("SonicWall SMA 1000 series");
  await expect(page.locator("main")).toContainText("Movable Type CMS");
  // You-can-ignore block names the notable non-fits.
  await expect(page.locator("main")).toContainText(
    "You can ignore (this week)",
  );
  await expect(page.locator("main")).toContainText("ServiceNow AI Platform");
  // The standing footer links the machine-readable copies.
  await expect(
    page.locator('main a[href="/fix-list/latest.json"]'),
  ).toHaveCount(1);
  await expect(page.locator('main a[href="/fix-list/feed.xml"]')).toHaveCount(1);
});

test("the dated edition page carries its own facts and the insurance check offer", async ({
  page,
}) => {
  await page.goto("/fix-list/2027-01-06/?cb=fixlist-1");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "This Week's Fix List — January 6, 2027",
  );
  // Item detail fields from the data file.
  await expect(page.locator("main")).toContainText(
    "How to tell if you have it: Settings → General → About. Version below 27.3.1 on an iPhone or iPad.",
  );
  await expect(page.locator("main")).toContainText(
    "Upgrade to platform-hotfix 12.4.3-04052 or higher.",
  );
  // Every item links its vendor advisory (external, https).
  const advisories = page.locator('main a[target="_blank"][rel="noopener noreferrer"]');
  expect(await advisories.count()).toBeGreaterThanOrEqual(4);
  for (const href of await advisories.evaluateAll((els) =>
    els.map((el) => (el as HTMLAnchorElement).getAttribute("href") ?? ""),
  )) {
    expect(href.startsWith("https://")).toBe(true);
  }
  // The 10-minute check links the $1,500 review.
  const review = page.locator(
    'main a[href="/services/cyber-insurance-readiness/"]',
  );
  await expect(review).toHaveCount(1);
  await expect(review).toContainText("$1,500 fixed");
  // The band breadcrumb links the hub. Follow-up: the "All editions"
  // link above the band is gone, so the breadcrumb is the only one
  // (the archive lists edition URLs, not the hub).
  await expect(
    page.locator('main a[href="/fix-list/"]'),
  ).toHaveCount(1);
});

test("latest.json serves the current edition's facts verbatim", async ({
  request,
}) => {
  const response = await request.get("/fix-list/latest.json?cb=fixlist-1");
  expect(response.status()).toBe(200);
  const data = (await response.json()) as {
    editionDate: string;
    items?: { product: string; vendorUrl: string }[];
  };
  expect(data.editionDate).toBe("2027-01-06");
  expect(data.items?.map((item) => item.product)).toEqual([
    "Apple iPhone and iPad (iOS and iPadOS)",
    "SonicWall SMA 1000 series (models 6210, 7210, 8200v)",
    "Movable Type CMS",
  ]);
});

test("feed.xml is valid RSS with one item per edition", async ({
  request,
}) => {
  const response = await request.get("/fix-list/feed.xml?cb=fixlist-1");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  expect(xml).toContain("<rss version=\"2.0\"");
  const items = xml.match(/<item>/g) ?? [];
  expect(items.length).toBe(1);
  expect(xml).toContain(
    "<link>https://www.nextgridit.com/fix-list/2027-01-06/</link>",
  );
  expect(xml).toContain(
    "<guid isPermaLink=\"true\">https://www.nextgridit.com/fix-list/2027-01-06/</guid>",
  );
});

test("the sitemap carries the hub and editions, not the JSON or RSS files", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml?cb=fixlist-1")).text();
  expect(sitemap).toContain("<loc>https://www.nextgridit.com/fix-list/</loc>");
  expect(sitemap).toContain(
    "<loc>https://www.nextgridit.com/fix-list/2027-01-06/</loc>",
  );
  expect(sitemap).not.toContain("/fix-list/latest.json");
  expect(sitemap).not.toContain("/fix-list/feed.xml");
});

test("the llms surface carries the fix-list topic and edition URLs", async ({
  request,
}) => {
  const llms = await (await request.get("/llms.txt?cb=fixlist-2")).text();
  expect(llms).toContain("/llms/fix-list.md");
  const topic = await (
    await request.get("/llms/fix-list.md?cb=fixlist-2")
  ).text();
  expect(topic).toContain("https://www.nextgridit.com/fix-list/");
  expect(topic).toContain(
    "https://www.nextgridit.com/fix-list/2027-01-06/",
  );
  expect(topic).toContain("/fix-list/latest.json");
});

test("the fix-list hub is linked from the resources page and the lead-offer service page", async ({
  page,
}) => {
  // SEO finding 2 fix: two in-site links to the hub, so the URL family is
  // not orphaned.
  await page.goto("/resources/?cb=fixlist-2");
  const resourcesLink = page.locator('main a[href="/fix-list/"]');
  await expect(resourcesLink).toHaveCount(1);
  await expect(resourcesLink).toContainText("Read this week");

  await page.goto("/services/cyber-insurance-readiness/?cb=fixlist-2");
  const serviceLink = page.locator(
    'nav[aria-label="Related pages"] a[href="/fix-list/"]',
  );
  await expect(serviceLink).toHaveCount(1);
  await expect(serviceLink).toContainText("This Week's Fix List");
});
