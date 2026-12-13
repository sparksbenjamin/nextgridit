import { expect, test } from "@playwright/test";

// R-515: eight hub/standalone routes emitted a BreadcrumbList and rendered no
// visible trail. They now carry the R-454 markup, and the visible crumbs must
// equal the schema item for item.
const ROUTES = [
  { path: "/faq/", crumb: "FAQ" },
  { path: "/technologies/", crumb: "Technologies" },
  { path: "/services/", crumb: "Services" },
  { path: "/products/", crumb: "Products" },
  { path: "/industries/", crumb: "Industries" },
  { path: "/service-areas/", crumb: "Service Areas" },
  { path: "/local-first/", crumb: "Local-First Systems" },
  { path: "/labs/", crumb: "NextGrid Labs" },
] as const;

async function readTrail(page: import("@playwright/test").Page) {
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
      return {
        navCount: navs.length,
        crumbs: [] as Array<{ text: string; href: string | null; top: number }>,
        schema: [] as Array<{ name: string; url: string }>,
        schemaCount: 0,
        tops: [] as number[],
        right: 0,
        clientWidth: document.documentElement.clientWidth,
      };
    }
    const nav = navs[0] as HTMLElement;
    const crumbs = [...nav.children]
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

    const schemas: Array<Array<{ name: string; url: string }>> = [];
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

    const box = nav.getBoundingClientRect();
    return {
      navCount: 1,
      crumbs,
      schema: schemas[0] ?? [],
      schemaCount: schemas.length,
      tops: [...new Set(crumbs.map((crumb) => crumb.top))],
      right: Math.round(box.right),
      clientWidth: document.documentElement.clientWidth,
    };
  });
}

test.describe("hub and standalone pages carry a visible breadcrumb trail", () => {
  test("all eight routes: one trail, crumbs equal the schema", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ROUTES) {
      const response = await page.goto(route.path);
      expect(response?.status(), `${route.path} status`).toBe(200);
      const state = await readTrail(page);

      expect(state.navCount, `${route.path}: exactly one visible trail`).toBe(1);
      expect(state.schemaCount, `${route.path}: exactly one BreadcrumbList`).toBe(
        1,
      );
      expect(
        state.crumbs.length,
        `${route.path}: visible crumbs == schema items`,
      ).toBe(state.schema.length);
      expect(state.crumbs.length, `${route.path}: two-item hub trail`).toBe(2);

      for (const [index, crumb] of state.crumbs.entries()) {
        expect(crumb.text, `${route.path}: crumb ${index} text`).toBe(
          state.schema[index].name,
        );
        const schemaPath = new URL(state.schema[index].url).pathname;
        if (crumb.href) {
          expect(crumb.href, `${route.path}: crumb ${index} href`).toBe(
            schemaPath,
          );
          const target = await request.get(crumb.href, { maxRedirects: 0 });
          expect(target.status(), `${route.path}: ${crumb.href} 200`).toBe(200);
        } else {
          expect(index, `${route.path}: trailing crumb is the last item`).toBe(
            state.crumbs.length - 1,
          );
          expect(schemaPath, `${route.path}: trailing schema path`).toBe(
            route.path,
          );
        }
      }

      expect(state.crumbs[0].text, `${route.path}: first crumb`).toBe("Home");
      expect(state.crumbs[0].href, `${route.path}: Home href`).toBe("/");
      expect(
        state.crumbs[state.crumbs.length - 1].href,
        `${route.path}: trailing crumb is not a link`,
      ).toBeNull();
      expect(
        state.crumbs[state.crumbs.length - 1].text,
        `${route.path}: trailing crumb text`,
      ).toBe(route.crumb);
    }
  });

  test("390x844: the trail stays on one line inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/services/", "/products/", "/technologies/", "/labs/"]) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} status`).toBe(200);
      const state = await readTrail(page);
      expect(state.navCount, `${path}: one visible trail`).toBe(1);
      expect(state.tops, `${path}: crumbs on one line`).toHaveLength(1);
      expect(
        state.right,
        `${path}: trail right edge ${state.right} inside ${state.clientWidth}`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  });
});
