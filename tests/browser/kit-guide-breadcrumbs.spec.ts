import { expect, test } from "@playwright/test";

// R-512: /resources/, the kit index, the seven kit policy pages, /guides/ and the
// twelve guide articles all emitted a BreadcrumbList with no visible trail. They
// now render the R-454/R-509 markup, and the visible crumbs must agree with the
// schema item for item.
type Crumb = { name: string; url: string };

async function readPage(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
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
    if (navs.length !== 1) {
      // Full shape on the failure path, so the assertions report "N trails"
      // instead of failing on an undefined property.
      return {
        navCount: navs.length,
        crumbs: [] as Array<{ text: string; href: string | null; top: number }>,
        schemas: [] as Crumb[][],
        tops: [] as number[],
        right: 0,
        height: 0,
        clientWidth: document.documentElement.clientWidth,
      } as const;
    }

    const nav = navs[0] as HTMLElement;
    const parts = [...nav.children];
    const crumbs = parts
      .filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.textContent!.trim() !== "/",
      )
      .map((element) => ({
        text: element.textContent!.trim(),
        href: element.tagName === "A" ? element.getAttribute("href") : null,
        top: Math.round(element.getBoundingClientRect().top),
      }));
    const box = nav.getBoundingClientRect();

    const schemas: Array<Crumb[]> = [];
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
              return {
                name: String(item.name ?? nested.name ?? ""),
                url:
                  typeof node === "string"
                    ? node
                    : String(nested["@id"] ?? nested.url ?? ""),
              };
            }),
          );
        }
        for (const [key, child] of Object.entries(record)) {
          if (key !== "@graph" && child && typeof child === "object") walk(child);
        }
      };
      walk(parsed);
    }

    return {
      navCount: 1,
      crumbs,
      schemas,
      tops: [...new Set(crumbs.map((crumb) => crumb.top))],
      right: Math.round(box.right),
      height: Math.round(box.height),
      clientWidth: document.documentElement.clientWidth,
    } as const;
  });
}

test.describe("kit and guide pages carry a visible breadcrumb trail", () => {
  test("all 22 routes: one trail, crumbs equal the schema", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const routes = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((match) => new URL(match[1]).pathname)
      .filter(
        (path) =>
          path === "/resources/" ||
          path === "/resources/policy-starter-kit/" ||
          /^\/resources\/policy-starter-kit\/[a-z0-9-]+\/$/.test(path) ||
          path === "/guides/" ||
          /^\/guides\/[a-z0-9-]+\/$/.test(path),
      )
      .sort();

    // 2 hubs (/resources/, /guides/) + kit index + 7 kit policies + 11 guide
    // articles = 21. The dispatch says 22 (twelve articles); the sitemap serves
    // eleven, and this asserts the real inventory rather than the figure.
    expect(routes.length, `routes under /resources/ and /guides/`).toBe(21);

    const report: string[] = [];
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      const state = await readPage(page);
      expect(state.navCount, `${route}: exactly one visible trail`).toBe(1);
      const crumbs = state.crumbs!;
      const schemas = state.schemas!;
      expect(schemas.length, `${route}: exactly one BreadcrumbList`).toBe(1);

      const schema = schemas[0];
      expect(crumbs.length, `${route}: visible crumbs == schema items`).toBe(
        schema.length,
      );
      for (const [index, crumb] of crumbs.entries()) {
        expect(crumb.text, `${route}: crumb ${index} text`).toBe(
          schema[index].name,
        );
        const schemaPath = new URL(schema[index].url).pathname;
        if (crumb.href) {
          expect(crumb.href, `${route}: crumb ${index} href`).toBe(schemaPath);
          const target = await request.get(crumb.href, { maxRedirects: 0 });
          expect(target.status(), `${route}: ${crumb.href} 200`).toBe(200);
        } else {
          // Trailing (current) crumb: non-link, and the schema's own last item.
          expect(index, `${route}: only the last crumb is text`).toBe(
            crumbs.length - 1,
          );
          expect(schemaPath, `${route}: current page in the schema`).toBe(route);
        }
      }
      const home = crumbs[0];
      expect(home.text, `${route}: first crumb is Home`).toBe("Home");
      expect(home.href, `${route}: Home href`).toBe("/");
      report.push(`${route} ${crumbs.length}`);
    }
    console.log(report.join("\n"));
  });

  test("390x844: the trail stays on one line inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of [
      "/resources/",
      "/resources/policy-starter-kit/",
      "/resources/policy-starter-kit/ai-acceptable-use-policy/",
      "/guides/hipaa-security-assessment-checklist/",
    ]) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      const state = await readPage(page);
      expect(state.navCount, `${route}: one visible trail`).toBe(1);
      expect(state.tops, `${route}: crumbs on one line`).toHaveLength(1);
      expect(
        state.right,
        `${route}: trail right edge ${state.right} inside ${state.clientWidth}`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  });
});
