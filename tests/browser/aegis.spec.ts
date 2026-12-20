import { expect, test } from "@playwright/test";
const repository = "https://github.com/nextgridit-team/Aegis-WAF";

test("Aegis screenshot explorer supports keyboard selection and real image destinations", async ({
  page,
}) => {
  await page.goto("/products/aegis-waf/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Aegis WAF",
  );
  const tabs = page.getByRole("tablist", { name: "Product screenshots" });
  await tabs.getByRole("tab", { name: "Traffic visibility" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Policy control" })).toBeFocused();
  await expect(page.getByRole("tabpanel").getByRole("img")).toHaveAttribute(
    "src",
    "/aegis/curated-set-builder.webp",
  );
  await page.keyboard.press("End");
  await expect(
    tabs.getByRole("tab", { name: "TLS certificates" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("link", { name: "Open full-size screenshot" }),
  ).toHaveAttribute(
    "href",
    `${repository}/blob/main/docs/screenshots/certificates-current.png`,
  );
  await page.keyboard.press("Home");
  await expect(
    tabs.getByRole("tab", { name: "Traffic visibility" }),
  ).toHaveAttribute("aria-selected", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  // R-206: the WAF page now carries the sitewide mobile contact bar, so this
  // route is no longer the exception among product pages.
  await expect(page.locator(".mobile-contact-bar")).toHaveCount(1);
  await tabs.getByRole("tab", { name: "Policy control" }).click();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await expect
    .poll(() =>
      page
        .getByRole("tabpanel")
        .getByRole("img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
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
  await expect(page.locator("#use-cases")).toContainText("HTTP APIs and streaming services");
  await expect(page.locator("#get-started")).toContainText("Start with one application.");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>https://www.nextgridit.com/products/aegis-waf/</loc>");
  expect(sitemap).not.toContain("<loc>https://www.nextgridit.com/aegis/WAF/</loc>");
  expect(sitemap).not.toContain("<loc>https://www.nextgridit.com/aegis/</loc>");
  await page.goto("/");
  // R-837: the Aegis homepage feature moved off the page; the trust row keeps
  // Aegis WAF discoverable from / through the products hub.
  await expect(
    page.getByRole("link", {
      name: "MIT-licensed Aegis WAF and SSH-MCP",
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
  // R-447: without JS the showcase presents every screenshot it advertises, so
  // this is three visible panels with three visible images, not one.
  await expect(page.getByRole("tabpanel")).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const panel = page.getByRole("tabpanel").nth(index);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("img")).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Install Aegis WAF" }),
  ).toHaveAttribute("href", `${repository}#quickstart`);
  const licenseFaq = page
    .locator("details")
    .filter({ hasText: "Is Aegis WAF free to use?" });
  await licenseFaq.locator("summary").click();
  await expect(licenseFaq).toContainText("MIT license");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});
