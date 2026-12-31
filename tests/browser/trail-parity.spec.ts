import { expect, test } from "@playwright/test";

// R-524 + R-526: /case-studies/ and its detail pages rendered no visible trail
// at all, and the technologies / industries / service-areas detail templates
// rendered two crumbs against a three-item BreadcrumbList. The schema is the
// source of truth: one visible trail per route, names and count identical.

type State = {
  navCount: number;
  crumbs: Array<{
    text: string;
    href: string | null;
    top: number;
    scrollWidth: number;
    clientWidth: number;
    widestLine: number;
  }>;
  schema: Array<{ name: string; url: string }>;
  schemaCount: number;
  tops: number[];
  right: number;
  clientWidth: number;
};

async function readTrail(page: import("@playwright/test").Page): Promise<State> {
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
    if (navs.length !== 1) {
      return {
        navCount: navs.length,
        crumbs: [],
        schema: schemas[0] ?? [],
        schemaCount: schemas.length,
        tops: [],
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
      .map((element) => {
        // R-549: measure the laid-out text too — a box-only check cannot see
        // an ellipsis.
        const range = document.createRange();
        range.selectNodeContents(element);
        return {
          text: element.textContent!.trim(),
          href: element.tagName === "A" ? element.getAttribute("href") : null,
          top: Math.round(element.getBoundingClientRect().top),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          widestLine: Math.round(
            Math.max(0, ...[...range.getClientRects()].map((rect) => rect.width)),
          ),
        };
      });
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

test.describe("trail parity across case studies and the reference detail templates", () => {
  let routes: string[] = [];

  test.beforeAll(async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const all = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => new URL(match[1]).pathname,
    );
    routes = all
      .filter(
        (path) =>
          path === "/case-studies/" ||
          /^\/case-studies\/[a-z0-9-]+\/$/.test(path) ||
          /^\/technologies\/[a-z0-9-]+\/$/.test(path) ||
          /^\/industries\/[a-z0-9-]+\/$/.test(path) ||
          /^\/service-areas\/[a-z0-9-]+\/$/.test(path) ||
          /^\/services\/[a-z0-9-]+\/$/.test(path),
      )
      .sort();
    // 1 hub + 4 studies + 22 technologies + 6 industries + 5 service areas
    // + 20 service details (R-531; R-833/R-835 added two). R-832's /pricing/
    // is outside this filter's template families, so the count is unchanged.
    expect(routes.length, "route inventory").toBe(59);
  });

  test("every route: one trail, crumbs equal the schema", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      const state = await readTrail(page);

      expect(state.navCount, `${route}: one visible trail`).toBe(1);
      expect(state.schemaCount, `${route}: one BreadcrumbList`).toBe(1);
      expect(
        state.crumbs.length,
        `${route}: visible crumbs == schema items`,
      ).toBe(state.schema.length);

      for (const [index, crumb] of state.crumbs.entries()) {
        expect(crumb.text, `${route}: crumb ${index} text`).toBe(
          state.schema[index].name,
        );
        const schemaPath = new URL(state.schema[index].url).pathname;
        if (crumb.href) {
          expect(crumb.href, `${route}: crumb ${index} href`).toBe(schemaPath);
          const target = await request.get(crumb.href, { maxRedirects: 0 });
          expect(target.status(), `${route}: ${crumb.href} 200`).toBe(200);
        } else {
          expect(index, `${route}: trailing crumb is last`).toBe(
            state.crumbs.length - 1,
          );
          expect(schemaPath, `${route}: trailing crumb path`).toBe(route);
        }
      }
      expect(state.crumbs[0].text, `${route}: first crumb`).toBe("Home");
      expect(state.crumbs[0].href, `${route}: Home href`).toBe("/");
      expect(
        state.crumbs[state.crumbs.length - 1].href,
        `${route}: trailing crumb is not a link`,
      ).toBeNull();
    }
  });

  test("service details at 320x568 with root 200% stay contained", async ({ page }) => {
    // R-531: the trailing crumb now carries service.title, which is much longer
    // than the old shortLabel. At 320 px with root 200 % the trail must still be
    // one line inside the viewport and the document must not scroll sideways.
    await page.setViewportSize({ width: 320, height: 568 });
    const serviceRoutes = routes.filter((path) =>
      /^\/services\/[a-z0-9-]+\/$/.test(path),
    );
    expect(serviceRoutes.length, "21 service details").toBe(21);

    for (const route of serviceRoutes) {
      await page.goto(route);
      await page.evaluate(() => {
        document.documentElement.style.setProperty("font-size", "32px", "important");
      });
      await page.waitForTimeout(300);
      const state = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
      }));
      expect(state, `${route} at 320/200%`).toEqual({
        scrollWidth: 320,
        clientWidth: 320,
        innerWidth: 320,
      });
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
    }
  });

  test("service trails: no crumb is clipped at 390, normal and root 200%", async ({
    page,
  }) => {
    // R-531 phone leg (Review): the one-line treatment squeezed Home and
    // Services below their own text once the trailing crumb carried
    // service.title. Measured per crumb, in both text states, on every service
    // detail: every crumb must render its whole label, and the trail itself
    // must stay inside the viewport, clear of the eyebrow, the H1 and the bar.
    const measure = () =>
      page.evaluate(() => {
        const doc = document.documentElement;
        const visible = (element: Element) => {
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return box.width > 0 && box.height > 0 && style.visibility !== "hidden";
        };
        const navs = [
          ...document.querySelectorAll('main nav[aria-label*="breadcrumb" i]'),
        ].filter(visible);
        const schemas = [
          ...document.querySelectorAll('script[type="application/ld+json"]'),
        ].flatMap((script) => {
          const parsed = JSON.parse(script.textContent || "null");
          const nodes = parsed && parsed["@graph"] ? parsed["@graph"] : [parsed];
          return Array.isArray(nodes) ? nodes : [nodes];
        });
        const nav = navs[0] as HTMLElement | undefined;
        const children = nav ? ([...nav.children] as HTMLElement[]) : [];
        const crumbs = children.filter(
          (element) =>
            element.getAttribute("aria-hidden") !== "true" &&
            element.textContent!.trim() !== "/",
        );
        const bar = [...document.querySelectorAll<HTMLElement>("body *")].find(
          (element) =>
            /contact-bar|mobile-contact-bar/.test(element.className || "") &&
            element.getBoundingClientRect().height > 0,
        );
        // Site alignment Batch 1: the shared-style service template carries
        // the same invariant (trail above the eyebrow, H1 and bar) with its
        // own classes, so both templates are measured.
        const eyebrow = document.querySelector<HTMLElement>(
          "main .detail-hero .eyebrow, main .style-band .style-eyebrow",
        );
        const h1 = document.querySelector<HTMLElement>("main h1");
        const navBox = nav ? nav.getBoundingClientRect() : null;
        return {
          navCount: navs.length,
          schemaCount: schemas.filter(
            (node) =>
              !!node &&
              typeof node === "object" &&
              (node as Record<string, unknown>)["@type"] === "BreadcrumbList",
          ).length,
          crumbs: crumbs.map((element) => ({
            text: element.textContent!.trim(),
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            right: Math.round(element.getBoundingClientRect().right),
          })),
          childRights: children.map((element) =>
            Math.round(element.getBoundingClientRect().right),
          ),
          navScrollWidth: nav ? nav.scrollWidth : 0,
          navClientWidth: nav ? nav.clientWidth : 0,
          trailBottom: navBox ? Math.round(navBox.bottom) : 0,
          eyebrowTop: eyebrow ? Math.round(eyebrow.getBoundingClientRect().top) : 0,
          h1Top: h1 ? Math.round(h1.getBoundingClientRect().top) : 0,
          h1LineBottom: h1
            ? Math.round(
                h1.getBoundingClientRect().top +
                  parseFloat(getComputedStyle(h1).lineHeight || "0"),
              )
            : 0,
          barTop: bar ? Math.round(bar.getBoundingClientRect().top) : 0,
          doc: {
            scrollWidth: doc.scrollWidth,
            clientWidth: doc.clientWidth,
            innerWidth: window.innerWidth,
          },
        };
      });

    await page.setViewportSize({ width: 390, height: 844 });
    const serviceRoutes = routes.filter((path) =>
      /^\/services\/[a-z0-9-]+\/$/.test(path),
    );
    expect(serviceRoutes.length, "21 service details").toBe(21);

    for (const zoom of [false, true]) {
      for (const route of serviceRoutes) {
        await page.goto(route);
        await page.evaluate((boost) => {
          if (boost) {
            document.documentElement.style.setProperty(
              "font-size",
              "32px",
              "important",
            );
          } else {
            document.documentElement.style.removeProperty("font-size");
          }
        }, zoom);
        await page.waitForTimeout(300);
        const state = await measure();
        const label = `${route} at 390${zoom ? "/200%" : ""}`;

        expect(state.navCount, `${label}: one visible trail`).toBe(1);
        expect(state.schemaCount, `${label}: one BreadcrumbList`).toBe(1);
        expect(state.crumbs.length, `${label}: three crumbs`).toBe(3);
        for (const crumb of state.crumbs) {
          expect(
            crumb.scrollWidth,
            `${label}: "${crumb.text}" clipped (${crumb.scrollWidth}/${crumb.clientWidth})`,
          ).toBeLessThanOrEqual(crumb.clientWidth + 1);
          expect(crumb.right, `${label}: "${crumb.text}" inside the viewport`)
            .toBeLessThanOrEqual(390);
        }
        expect(
          state.navScrollWidth,
          `${label}: trail does not overflow its box`,
        ).toBeLessThanOrEqual(state.navClientWidth + 1);
        for (const right of state.childRights) {
          expect(right, `${label}: no child right of 390`).toBeLessThanOrEqual(390);
        }
        expect(state.doc, `${label}: document containment`).toEqual({
          scrollWidth: 390,
          clientWidth: 390,
          innerWidth: 390,
        });
        expect(state.trailBottom, `${label}: clear of the eyebrow`).toBeLessThanOrEqual(
          state.eyebrowTop,
        );
        expect(state.trailBottom, `${label}: clear of the H1`).toBeLessThanOrEqual(
          state.h1Top,
        );
        expect(
          state.h1LineBottom,
          `${label}: first H1 line clear of the bar`,
        ).toBeLessThanOrEqual(state.barTop || 844);
      }
    }
  });

  // R-549: the one-line-only contract is superseded — at 390 the trail wraps to
  // two lines at most and every crumb keeps its whole label.
  test("390: at most two lines, no ellipsis, and root 200% contained", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const samples = [
      "/case-studies/",
      "/case-studies/msp-transition/",
      "/technologies/entra-id/",
      "/industries/medical-offices/",
      "/service-areas/seneca-sc/",
    ];
    for (const route of samples) {
      await page.goto(route);
      // Reset any zoom left by a previous sample or a neighbouring test, then
      // settle before measuring: the scroll width is only meaningful once the
      // browser has re-laid out at the current root size.
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
      await page.waitForTimeout(120);
      const state = await readTrail(page);
      expect(state.navCount, `${route}: one trail`).toBe(1);
      expect(
        state.tops.length,
        `${route}: at most two lines (got ${state.tops.length})`,
      ).toBeLessThanOrEqual(2);
      for (const crumb of state.crumbs) {
        expect(
          crumb.scrollWidth,
          `${route}: "${crumb.text}" box overflow`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.widestLine,
          `${route}: "${crumb.text}" is ellipsised (${crumb.widestLine}/${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
      }
      expect(state.right, `${route}: inside the viewport`).toBeLessThanOrEqual(
        state.clientWidth + 1,
      );

      await page.evaluate(() => {
        document.documentElement.style.setProperty("font-size", "32px", "important");
      });
      await page.waitForTimeout(400);
      const zoomed = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
      }));
      expect(zoomed, `${route} at 390/200%`).toEqual({
        scrollWidth: 390,
        clientWidth: 390,
        innerWidth: 390,
      });
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
    }
  });
});
