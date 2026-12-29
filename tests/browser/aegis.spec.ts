import { expect, test } from "@playwright/test";
const repository = "https://github.com/nextgridit-team/Aegis-WAF";

test("the WAF hero carries the README banner and the GitHub link", async ({
  page,
}) => {
  await page.goto("/products/aegis-waf/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Aegis WAF",
  );
  // The rc1 screenshot explorer is retired; the README's own banner graphic
  // replaces the hero art, with a real image behind it.
  const banner = page.locator('img[src="/aegis/readme-banner-light.png"]');
  await expect(banner).toHaveCount(1);
  await expect
    .poll(() =>
      banner.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 844 });
  // R-206: the WAF page now carries the sitewide mobile contact bar, so this
  // route is no longer the exception among product pages.
  await expect(page.locator(".mobile-contact-bar")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Explore on GitHub" }).first(),
  ).toHaveAttribute("href", repository);
});

test("Aegis WAF has one canonical landing page with product-specific metadata", async ({
  page,
  request,
}) => {
  for (const path of [
    "/aegis/",
    "/aegis",
    "/aegis.html",
    "/aegis/index.html",
    "/aegis/waf/",
    "/aegis/WAF",
    "/aegis/WAF/",
    "/aegis/WAF/index.html",
    "/aegis/WAF.html",
  ]) {
    const response = await request.get(`${path}?ref=github`, { maxRedirects: 0 });
    expect(response.status(), path).toBe(308);
    // One hop: the Location is the served product URL, not another alias.
    expect(new URL(response.headers().location).pathname, path).toBe(
      "/products/aegis-waf/",
    );
    expect(new URL(response.headers().location).search).toBe("?ref=github");
    // ...and that destination answers 200 without a further redirect.
    const destination = await request.get(
      `${new URL(response.headers().location).pathname}?ref=github`,
      { maxRedirects: 0 },
    );
    expect(destination.status(), path).toBe(200);
  }
  await page.goto("/products/aegis-waf/");
  await expect(page).toHaveTitle("Aegis WAF — Open-Source Web Application Firewall | NextGridIT");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.nextgridit.com/products/aegis-waf/");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://www.nextgridit.com/products/aegis-waf/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Aegis WAF.*open-source.*self-hosted/);
  const schema = JSON.parse(await page.locator("#aegis-software-schema").innerText());
  expect(schema.name).toBe("Aegis WAF");
  expect(schema.url).toBe("https://www.nextgridit.com/products/aegis-waf/");
  expect(schema.sameAs).toBe(repository);
  await expect(page.locator("#what-it-is")).toContainText("guard at the door");
  await expect(page.locator("#get-started")).toContainText("One line in a terminal.");
  expect(await page.locator("#what-it-refuses h3").count()).toBeGreaterThanOrEqual(6);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>https://www.nextgridit.com/products/aegis-waf/</loc>");
  expect(sitemap).not.toContain("<loc>https://www.nextgridit.com/aegis/WAF/</loc>");
  expect(sitemap).not.toContain("<loc>https://www.nextgridit.com/aegis/</loc>");
  await page.goto("/");
  // R-837: the Aegis homepage feature moved off the page; the trust row keeps
  // Aegis WAF discoverable from / through the products hub.
  await expect(
    page.getByRole("link", {
      name: "Open-source Aegis WAF and SSH-MCP",
    }),
  ).toHaveAttribute("href", "/products/");
});

test("Aegis stays discoverable, readable and useful without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}/products/aegis-waf/`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // R-447's successor: without JS the page still presents every figure it
  // advertises — the retired rc1 showcase is gone, so the README graphics
  // render as plain figures with real images.
  const figures = page.locator("main figure img");
  expect(await figures.count()).toBeGreaterThanOrEqual(6);
  for (const image of await figures.all()) {
    await expect(image).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Explore on GitHub" }).first(),
  ).toHaveAttribute("href", `${repository}`);
  // The licence section carries the AGPL statement without any FAQ.
  await expect(page.locator("#licence")).toContainText("AGPL v3.0");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});
