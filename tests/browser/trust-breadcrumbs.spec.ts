import { expect, test } from "@playwright/test";

// R-509: /about/ rendered one visible breadcrumb nav (R-454), but /compliance/,
// /company-facts/ and /privacy/ rendered none — two of them emitted a
// BreadcrumbList no visitor could see, and /privacy/ had neither. All four now
// serve the same trail, and the visible crumbs must agree with the schema.
const ROUTES = [
  { path: "/about/", crumb: "About" },
  { path: "/compliance/", crumb: "Compliance and Frameworks" },
  { path: "/company-facts/", crumb: "Company Facts" },
  { path: "/privacy/", crumb: "Privacy Policy" },
] as const;

test.describe("trust and company pages carry a visible breadcrumb trail", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    test(`visible trail at ${width}x${height}`, async ({ page, request }) => {
      await page.setViewportSize({ width, height });

      for (const route of ROUTES) {
        await page.goto(route.path);
        const trail = await page.evaluate(() => {
          const navs = [
            ...document.querySelectorAll('main nav[aria-label*="breadcrumb" i]'),
          ].filter((nav) => {
            const box = nav.getBoundingClientRect();
            const style = getComputedStyle(nav);
            return (
              box.height > 0 &&
              box.width > 0 &&
              style.visibility !== "hidden" &&
              style.display !== "none"
            );
          });
          if (navs.length !== 1) {
            // Keep the shape identical on the failure path so the assertions
            // below report "0 trails" instead of a TypeScript/undefined error.
            return {
              count: navs.length,
              homeText: null as string | null,
              trailingTag: null as string | null,
              trailingText: null as string | null,
              trailingIsCurrent: false,
              tops: [] as number[],
              right: 0,
              viewport: document.documentElement.clientWidth,
              links: [] as string[],
            };
          }
          const nav = navs[0] as HTMLElement;
          const box = nav.getBoundingClientRect();
          const home = nav.querySelector('a[href="/"]');
          const crumbs = [...nav.querySelectorAll("a[href], span")].filter(
            (element) =>
              element.getAttribute("aria-hidden") !== "true" &&
              element.textContent!.trim() !== "/",
          );
          const trailing = crumbs[crumbs.length - 1];
          return {
            count: 1,
            homeText: home ? home.textContent!.trim() : null,
            trailingTag: trailing ? trailing.tagName : null,
            trailingText: trailing ? trailing.textContent!.trim() : null,
            trailingIsCurrent:
              trailing
                ? trailing.getAttribute("aria-current") === "page" ||
                  trailing.tagName !== "A"
                : false,
            tops: [
              ...new Set(
                crumbs.map((element) =>
                  Math.round(element.getBoundingClientRect().top),
                ),
              ),
            ],
            right: Math.round(box.right),
            viewport: document.documentElement.clientWidth,
            links: [...nav.querySelectorAll("a[href]")].map((a) =>
              a.getAttribute("href"),
            ),
          };
        });

        expect(trail.count, `${route.path} @${width}: one visible trail`).toBe(1);
        expect(trail.homeText, `${route.path} @${width}: Home label`).toBe("Home");
        expect(trail.trailingText, `${route.path} @${width}: trailing crumb`).toBe(
          route.crumb,
        );
        expect(
          trail.trailingIsCurrent,
          `${route.path} @${width}: trailing item is not a link or is aria-current`,
        ).toBe(true);
        expect(
          trail.tops,
          `${route.path} @${width}: crumbs on one line`,
        ).toHaveLength(1);
        expect(
          trail.right,
          `${route.path} @${width}: trail inside the viewport`,
        ).toBeLessThanOrEqual(trail.viewport + 1);

        // Every visible crumb link resolves.
        for (const href of trail.links!) {
          const response = await request.get(href!, { maxRedirects: 0 });
          expect(response.status(), `${route.path} @${width}: ${href}`).toBe(200);
        }

        // The schema declares the same trail the visitor sees.
        const schema = await page.evaluate(() => {
          const lists: Array<{ items: Array<{ name: string; url: string }> }> = [];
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
                const items = (record.itemListElement as Array<Record<string, unknown>>) || [];
                lists.push({
                  // createBreadcrumbSchema emits ListItem nodes with `name` on
                  // the ListItem and a plain-string `item` URL — not a nested
                  // node — so read both shapes.
                  items: items.map((item) => {
                    const node = item.item;
                    const nested =
                      node && typeof node === "object"
                        ? (node as Record<string, unknown>)
                        : {};
                    return {
                      name: String(item.name ?? nested.name ?? ""),
                      url: String(
                        typeof node === "string"
                          ? node
                          : (nested["@id"] ?? nested.url ?? ""),
                      ),
                    };
                  }),
                });
              }
              for (const [key, child] of Object.entries(record)) {
                if (key !== "@graph" && child && typeof child === "object") walk(child);
              }
            };
            walk(parsed);
          }
          return lists;
        });

        expect(
          schema.length,
          `${route.path} @${width}: exactly one BreadcrumbList`,
        ).toBe(1);
        const items = schema[0].items;
        expect(
          items.length,
          `${route.path} @${width}: schema items == visible crumbs`,
        ).toBe(trail.links!.length + 1);
        expect(items[items.length - 1].name, `${route.path}: schema trailing name`)
          .toBe(route.crumb);
        for (const item of items) {
          const response = await request.get(new URL(item.url).pathname, {
            maxRedirects: 0,
          });
          expect(response.status(), `${route.path}: schema target ${item.url}`).toBe(
            200,
          );
        }
        expect(
          new URL(items[0].url).pathname,
          `${route.path}: schema starts at home`,
        ).toBe("/");
      }
    });
  }
});
