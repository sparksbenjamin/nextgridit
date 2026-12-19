import { expect, test, type Browser } from "@playwright/test";

// R-445 + R-447: the served DOM without JavaScript must not present controls
// that cannot work. These assertions live in their own file so site.spec.ts
// stays untouched.

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

async function noJsPage(browser: Browser, width: number, height: number) {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width, height },
  });
  const page = await context.newPage();
  players.push(page);
  return { context, page };
}

const players: import("@playwright/test").Page[] = [];
test.afterEach(async () => {
  for (const page of players.splice(0)) {
    await page.context().close();
  }
});

test("no-JS home presents the finder as static destination groups", async ({
  browser,
}) => {
  for (const { width, height } of VIEWPORTS) {
    const { page } = await noJsPage(browser, width, height);
    await page.goto("/");

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) => Boolean(element?.getClientRects().length);
      const finder = document.querySelector(".service-finder");
      const links = finder
        ? [...finder.querySelectorAll(".finder-links a[href]")]
        : [];
      return {
        visibleTabs: finder
          ? [...finder.querySelectorAll('[role="tab"]')].filter(visible).length
          : 0,
        finderLinks: links.length,
        visibleLinks: links.filter(visible).length,
        hrefs: links.map((link) => link.getAttribute("href")),
        h1: [...document.querySelectorAll("main h1")].filter(visible).length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.visibleTabs,
      `${width}px: no inert finder tab may be visible without JS`,
    ).toBe(0);
    expect(state.finderLinks, `${width}px: ten finder links`).toBe(10);
    expect(
      state.visibleLinks,
      `${width}px: all ten finder links are reachable`,
    ).toBe(10);
    expect(new Set(state.hrefs).size, `${width}px: ten distinct paths`).toBe(10);
    expect(state.h1, `${width}px: one visible main heading`).toBe(1);
    expect(
      state.scrollWidth,
      `${width}px: no horizontal overflow on the home page`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);
  }
});

test("every no-JS finder destination answers 200", async ({ browser }) => {
  const { page } = await noJsPage(browser, 1440, 900);
  await page.goto("/");
  const hrefs = await page.evaluate(() =>
    [...document.querySelectorAll(".service-finder .finder-links a[href]")].map(
      (link) => link.getAttribute("href") as string,
    ),
  );
  expect(hrefs.length).toBe(10);
  for (const href of hrefs) {
    const response = await page.request.get(href, { maxRedirects: 0 });
    expect(response.status(), href).toBe(200);
  }
});

test("no-JS labs hides the scan form and names the real doors", async ({
  browser,
}) => {
  for (const { width, height } of VIEWPORTS) {
    const { page } = await noJsPage(browser, width, height);
    const scans: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/surface-scan")) scans.push(request.url());
    });
    await page.goto("/labs/");

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) => Boolean(element?.getClientRects().length);
      const forms = [...document.querySelectorAll("form")];
      const scanForm = forms.find((form) =>
        /surface-scan|Public domain|mail provider/i.test(form.textContent ?? "") ||
        Boolean(form.querySelector('input[placeholder="example.com"]')),
      );
      const notice = [...document.querySelectorAll("noscript")].find((element) =>
        /needs JavaScript/i.test(element.textContent ?? ""),
      );
      return {
        visibleForms: forms.filter(visible).length,
        scanFormVisible: scanForm ? visible(scanForm) : false,
        noticeVisible: notice ? visible(notice) : false,
        noticeLinks: notice
          ? [...notice.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))
          : [],
        submitButtons: [...document.querySelectorAll('button[type="submit"]')].filter(visible).length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.scanFormVisible,
      `${width}px: the surface-scan form is not presented without JS`,
    ).toBe(false);
    expect(
      state.noticeVisible,
      `${width}px: a notice explains that the lookup needs scripting`,
    ).toBe(true);
    expect(
      state.noticeLinks,
      `${width}px: the notice names the contact doors`,
    ).toEqual(
      expect.arrayContaining([
        "/contact/",
        "/contact/#brief",
        expect.stringContaining("bookings.cloud.microsoft"),
      ]),
    );
    expect(
      state.scrollWidth,
      `${width}px: no horizontal overflow on /labs/`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);
    expect(scans, `${width}px: no surface-scan request was made`).toEqual([]);
  }
});

test("no-JS Aegis showcase presents only screens that exist", async ({
  browser,
}) => {
  for (const { width, height } of VIEWPORTS) {
    const { page } = await noJsPage(browser, width, height);
    await page.goto("/products/aegis-waf/");

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) => Boolean(element?.getClientRects().length);
      const panels = [...document.querySelectorAll('[role="tabpanel"]')];
      const dangling = [...document.querySelectorAll("[aria-controls]")]
        .filter(visible)
        .filter((element) => {
          const target = element.getAttribute("aria-controls") ?? "";
          return !target || !document.getElementById(target);
        })
        .map((element) => element.getAttribute("aria-controls"));
      const canonical = document.querySelector('link[rel="canonical"]');
      const ogUrl = document.querySelector('meta[property="og:url"]');
      return {
        visibleTabs: [...document.querySelectorAll('[role="tab"]')].filter(visible).length,
        panels: panels.length,
        visiblePanels: panels.filter(visible).length,
        visibleImages: panels.filter(visible).reduce(
          (count, panel) => count + [...panel.querySelectorAll("img")].filter(visible).length,
          0,
        ),
        captions: panels.filter(visible).map((panel) => panel.querySelector("h2")?.textContent?.trim() ?? null),
        dangling,
        canonical: canonical?.getAttribute("href") ?? null,
        ogUrl: ogUrl?.getAttribute("content") ?? null,
        h1: [...document.querySelectorAll("main h1")].filter(visible).length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.visibleTabs,
      `${width}px: no inert screenshot tab may be visible without JS`,
    ).toBe(0);
    expect(state.dangling, `${width}px: no dangling aria-controls`).toEqual([]);
    expect(
      state.visiblePanels,
      `${width}px: every screenshot the page advertises is presented`,
    ).toBe(state.panels);
    expect(state.visiblePanels, `${width}px: three screenshot panels`).toBe(3);
    expect(
      state.visibleImages,
      `${width}px: each panel shows its real image`,
    ).toBe(3);
    expect(state.captions, `${width}px: captions`).toEqual([
      "See the traffic reaching your applications.",
      "Choose the detections your application needs.",
      "Manage certificates alongside protection.",
    ]);
    expect(state.h1, `${width}px: one visible main heading`).toBe(1);
    expect(state.canonical, `${width}px: canonical`).toBe(
      "https://www.nextgridit.com/products/aegis-waf/",
    );
    expect(state.ogUrl, `${width}px: og:url`).toBe(
      "https://www.nextgridit.com/products/aegis-waf/",
    );
    expect(
      state.scrollWidth,
      `${width}px: no horizontal overflow on the Aegis page`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);
  }
});

test("the no-JS surfaces keep the site's other guarantees", async ({ browser }) => {
  const { page } = await noJsPage(browser, 1440, 900);

  const services = await (await page.request.get("/services/")).text();
  expect(
    services.match(/class="service-card"/g)?.length,
    "/services/ cards",
  ).toBe(20);
  expect(services, "/services/ numberOfItems").toContain('"numberOfItems":20');

  const products = await (await page.request.get("/products/")).text();
  expect(
    new Set(products.match(/href="\/products\/[a-z0-9-]+\//g) ?? []).size,
    "/products/ unique destinations",
  ).toBe(8);

  const industries = await (await page.request.get("/industries/")).text();
  expect(
    new Set(industries.match(/href="\/industries\/[a-z0-9-]+\//g) ?? []).size,
    "/industries/ unique destinations",
  ).toBe(6);

  const technologies = await (await page.request.get("/technologies/")).text();
  expect(
    technologies.match(/class="resource-card"/g)?.length,
    "/technologies/ cards",
  ).toBe(22);

  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect((await sitemap.text()).match(/<loc>/g)?.length, "sitemap URLs").toBe(101);

  const missing = await page.request.get("/definitely-not-a-page-r445/");
  expect(missing.status(), "true 404").toBe(404);
  expect(
    (await missing.text()).match(/<meta[^>]+name="robots"[^>]*noindex/g)?.length,
    "one noindex",
  ).toBe(1);

  await page.goto("/contact/");
  expect(await page.locator("#brief").count(), "one #brief").toBe(1);
  expect(await page.locator("#book-tab").count(), "one #book-tab").toBe(1);
  expect(
    await page.locator('a[href*="bookings.cloud.microsoft"]').count(),
    "booking entry present",
  ).toBeGreaterThanOrEqual(1);

  const hold = await page.request.get("/api/contact", { maxRedirects: 0 });
  expect(hold.status(), "GET /api/contact").toBe(405);
  expect(hold.headers()["allow"]).toBe("OPTIONS, POST");
  const bodyless = await page.request.post("/api/contact", { maxRedirects: 0 });
  expect(bodyless.status(), "bodyless POST /api/contact").toBe(415);
});

test("without JavaScript the dead brief submit is gone and the three doors stay", async ({
  browser,
}) => {
  // R-489: with scripting off, form#brief resolves to GET on its own URL, so
  // clicking "Send the brief" reloaded /contact/?website=…&problem=… and lost the
  // typed brief with no delivery or confirmation. The control now has to be gone
  // for no-JS visitors while the booking, mailto: and tel: doors stay usable.
  const noJs = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  const noJsPage = await noJs.newPage();
  await noJsPage.goto("/contact/?cb=r489-nojs-1440");

  const submit = noJsPage.locator("form#brief button[type=\"submit\"]");
  await expect(submit, "the dead Send the brief control exists in the DOM").toHaveCount(1);
  await expect(
    submit,
    "the dead Send the brief control is not visible without JS",
  ).toBeHidden();
  await expect(
    noJsPage.locator("form#brief"),
    "the form itself is still served",
  ).toHaveCount(1);

  const doors = await noJsPage.evaluate(() => {
    const visible = (element: HTMLElement | null) => {
      if (!element) return false;
      const box = element.getBoundingClientRect();
      return (
        box.width > 2 &&
        box.height > 2 &&
        getComputedStyle(element).visibility !== "hidden"
      );
    };
    const all = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")];
    return {
      booking: all.filter(
        (a) =>
          a.href.includes("bookings.cloud.microsoft") && visible(a),
      ).length,
      mailto: all.filter(
        (a) =>
          a.getAttribute("href") === "mailto:contact@nextgridit.com" &&
          visible(a),
      ).length,
      tel: all.filter(
        (a) => a.getAttribute("href") === "tel:+1-864-780-0202" && visible(a),
      ).length,
      brief: document.querySelectorAll("#brief").length,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
  expect(doors.booking, "a visible booking anchor without JS").toBeGreaterThan(0);
  expect(
    doors.mailto,
    "at least one visible mailto:contact@nextgridit.com",
  ).toBeGreaterThanOrEqual(1);
  expect(
    doors.tel,
    "at least one visible tel:+1-864-780-0202",
  ).toBeGreaterThanOrEqual(1);
  expect(doors.brief, "one #brief").toBe(1);
  expect(doors.scrollWidth).toBeLessThanOrEqual(doors.innerWidth);

  // 390 too: the control must not reappear at the narrow width.
  await noJsPage.setViewportSize({ width: 390, height: 844 });
  await noJsPage.goto("/contact/?cb=r489-nojs-390");
  await expect(
    noJsPage.locator("form#brief button[type=\"submit\"]"),
    "still hidden at 390 without JS",
  ).toBeHidden();
  await noJs.close();

  // JS on: the submit is back, exactly as before.
  const jsOn = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const jsPage = await jsOn.newPage();
  await jsPage.goto("/contact/?cb=r489-js-1440");
  await expect(
    jsPage.locator("form#brief button[type=\"submit\"]"),
    "the submit is visible with JS on",
  ).toBeVisible();
  await expect(jsPage.locator("#brief")).toHaveCount(1);
  await expect(jsPage.locator("#book-tab")).toHaveCount(1);
  await jsOn.close();
});
