import { expect, test } from "@playwright/test";

// R-539: all eight /products/<slug>/ pages rendered a two-item trail
// (Products / page) against a three-item BreadcrumbList (Home, Products, page),
// so no Home crumb existed anywhere in the product family. The trail must be
// the schema list verbatim — same count, same names, same order.

type Crumbs = {
  navCount: number;
  schemaCount: number;
  schemaNames: string[];
  crumbs: Array<{ text: string; href: string | null; current: boolean }>;
  homeLinks: number;
  lines: number;
  right: number;
  clientWidth: number;
};

const read = (page: import("@playwright/test").Page): Promise<Crumbs> =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const visible = (element: Element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return (
        box.width > 0 &&
        box.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden"
      );
    };
    const navs = [
      ...document.querySelectorAll('main nav[aria-label*="breadcrumb" i]'),
    ].filter(visible);
    const schemas: string[][] = [];
    for (const script of document.querySelectorAll(
      'script[type="application/ld+json"]',
    )) {
      const parsed = JSON.parse(script.textContent || "null");
      const walk = (value: unknown) => {
        if (Array.isArray(value)) {
          value.forEach(walk);
          return;
        }
        if (!value || typeof value !== "object") return;
        const record = value as Record<string, unknown>;
        if (record["@graph"]) walk(record["@graph"]);
        if (record["@type"] === "BreadcrumbList") {
          const items =
            (record.itemListElement as Array<Record<string, unknown>>) || [];
          schemas.push(
            items.map((item) => {
              const node = item.item;
              const nested =
                node && typeof node === "object"
                  ? (node as Record<string, unknown>)
                  : {};
              return String(item.name ?? nested.name ?? "");
            }),
          );
        }
        for (const [key, child] of Object.entries(record)) {
          if (key !== "@graph" && child && typeof child === "object") walk(child);
        }
      };
      walk(parsed);
    }
    const nav = navs[0] as HTMLElement | undefined;
    if (!nav) {
      return {
        navCount: navs.length,
        schemaCount: schemas.length,
        schemaNames: schemas[0] ?? [],
        crumbs: [],
        homeLinks: 0,
        lines: 0,
        right: 0,
        clientWidth: doc.clientWidth,
      };
    }
    const nodes = ([...nav.children] as HTMLElement[]).filter(
      (element) =>
        element.getAttribute("aria-hidden") !== "true" &&
        element.textContent!.trim() !== "/",
    );
    const box = nav.getBoundingClientRect();
    return {
      navCount: navs.length,
      schemaCount: schemas.length,
      schemaNames: schemas[0] ?? [],
      crumbs: nodes.map((element) => ({
        text: element.textContent!.trim(),
        href: element.tagName === "A" ? element.getAttribute("href") : null,
        current: element.getAttribute("aria-current") === "page",
      })),
      homeLinks: nodes.filter(
        (element) =>
          element.tagName === "A" && element.getAttribute("href") === "/",
      ).length,
      lines: new Set(
        nodes.map((element) => Math.round(element.getBoundingClientRect().top)),
      ).size,
      right: Math.round(box.right),
      clientWidth: doc.clientWidth,
    };
  });

test.describe("product detail breadcrumbs match their BreadcrumbList", () => {
  test("all eight product pages: Home first, three crumbs, names equal the schema", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sitemap = await page.request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const routes = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((match) => new URL(match[1]).pathname)
      .filter((path) => /^\/products\/[a-z0-9-]+\/$/.test(path))
      .sort();
    expect(routes.length, "product detail inventory").toBe(8);

    // Labs-vs-products (2026-12-30): Exploit Detections is published
    // research, so its trail reads Home / NextGrid Labs / Exploit Detections
    // while the URL stays /products/exploit-detections/.
    const middle = (route: string) =>
      route === "/products/exploit-detections/"
        ? { name: "NextGrid Labs", href: "/labs/" }
        : { name: "Products", href: "/products/" };

    const hub = await page.request.get("/products/");
    expect(hub.status(), "/products/ 200").toBe(200);
    const home = await page.request.get("/");
    expect(home.status(), "/ 200").toBe(200);

    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      const state = await read(page);

      expect(state.navCount, `${route}: one visible trail`).toBe(1);
      expect(state.schemaCount, `${route}: one BreadcrumbList`).toBe(1);
      expect(state.schemaNames, `${route}: schema has Home first`).toEqual([
        "Home",
        middle(route).name,
        expect.any(String),
      ]);
      expect(
        state.crumbs.map((crumb) => crumb.text),
        `${route}: visible crumbs equal the schema names in order`,
      ).toEqual(state.schemaNames);

      expect(state.homeLinks, `${route}: one Home link`).toBe(1);
      expect(state.crumbs[0].href, `${route}: Home href`).toBe("/");
      expect(
        state.crumbs[1].href,
        `${route}: ${middle(route).name} href`,
      ).toBe(middle(route).href);
      expect(
        state.crumbs[state.crumbs.length - 1].href,
        `${route}: trailing crumb is not a link`,
      ).toBeNull();
      expect(
        state.crumbs[state.crumbs.length - 1].current,
        `${route}: trailing crumb carries aria-current`,
      ).toBe(true);
    }
  });

  test("390x844: the three-crumb trail stays one line inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const routes = [
      "/products/aegis-ai-dlp/",
      "/products/aegis-api-mcp/",
      "/products/aegis-dns/",
      "/products/aegis-ssh-mcp/",
      "/products/aegis-waf/",
      "/products/dns-blocking/",
      "/products/exploit-detections/",
      "/products/exposure-intelligence/",
    ];
    for (const route of routes) {
      await page.goto(route);
      const state = await read(page);
      expect(state.navCount, `${route}: one visible trail`).toBe(1);
      expect(state.crumbs.length, `${route}: three crumbs`).toBe(3);
      expect(state.lines, `${route}: one line`).toBe(1);
      expect(state.right, `${route}: right edge inside the viewport`)
        .toBeLessThanOrEqual(state.clientWidth + 1);
      const widths = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
      }));
      expect(widths, `${route}: document containment`).toEqual({
        scrollWidth: 390,
        clientWidth: 390,
        innerWidth: 390,
      });
    }
  });
});
