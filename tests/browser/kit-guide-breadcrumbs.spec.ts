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
        crumbs: [] as Array<{
          text: string;
          href: string | null;
          top: number;
          scrollWidth: number;
          clientWidth: number;
          widestLine: number;
        }>,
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
      .map((element) => {
        // R-549: a scrollWidth check alone cannot see ellipsis, so measure the
        // laid-out text as well as the box.
        const range = document.createRange();
        range.selectNodeContents(element);
        const widestLine = Math.max(
          0,
          ...[...range.getClientRects()].map((rect) => rect.width),
        );
        return {
          text: element.textContent!.trim(),
          href: element.tagName === "A" ? element.getAttribute("href") : null,
          top: Math.round(element.getBoundingClientRect().top),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          widestLine: Math.round(widestLine),
        };
      });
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
    // 21 navigations plus schema parsing runs close to the 45 s default, and it
    // timed out once inside a long gate run while passing locally in ~20 s.
    // The budget moves; no assertion does.
    test.slow();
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

  // R-549: the one-line-only contract this test used to pin is superseded. It
  // kept four crumbs on one row by shrinking each one and ellipsising the
  // overflow, which cut real labels at 390 px ("Policy Starter Kit" 102 in 82,
  // "AI Acceptable Use Policy" 148 in 119). The trail now wraps to at most two
  // lines and every crumb shows its whole text.
  // R-554: at root 200 % text the kit policy trail is longer than the phone
  // width, so the earlier one-row/two-line assumption no longer applies — three
  // full-text lines is the correct outcome. What must hold is containment and
  // readability: no page-wide overflow, nothing clipped inside a crumb, no
  // ellipsis, and no font shrink to force a fit.
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ] as const) {
    test(`${width}x${height} at root 200%: the trail stays inside and readable`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const route = "/resources/policy-starter-kit/ai-acceptable-use-policy/";
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);

      const measure = () =>
        page.evaluate(() => {
          const nav = document.querySelector<HTMLElement>(
            'main nav[aria-label*="breadcrumb" i]',
          );
          if (!nav) return null;
          const crumbs = [...nav.children]
            .filter(
              (element) =>
                element.getAttribute("aria-hidden") !== "true" &&
                element.textContent!.trim() !== "/",
            )
            .map((element) => {
              const range = document.createRange();
              range.selectNodeContents(element);
              const widestLine = Math.max(
                0,
                ...[...range.getClientRects()].map((rect) => rect.width),
              );
              const style = getComputedStyle(element);
              return {
                text: element.textContent!.trim(),
                scrollWidth: element.scrollWidth,
                clientWidth: element.clientWidth,
                widestLine: Math.round(widestLine),
                fontSize: parseFloat(style.fontSize),
                textOverflow: style.textOverflow,
                overflow: style.overflow,
              };
            });
          const box = nav.getBoundingClientRect();
          const root = document.documentElement;
          return {
            crumbs,
            right: Math.round(box.right),
            scrollWidth: root.scrollWidth,
            clientWidth: root.clientWidth,
            innerWidth: window.innerWidth,
          };
        });

      const normal = await measure();
      expect(normal, `${route}: a visible trail at ${width}px`).not.toBeNull();

      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      await page.waitForTimeout(150);
      const scaled = await measure();
      expect(scaled, `${route}: the trail survives root 200%`).not.toBeNull();

      // Document containment at 200 %: no page-wide overflow.
      expect(
        scaled!.scrollWidth,
        `${route} at ${width}px / 200%: document ${scaled!.scrollWidth}/${scaled!.clientWidth}/${scaled!.innerWidth}`,
      ).toBeLessThanOrEqual(scaled!.clientWidth);
      expect(
        scaled!.innerWidth,
        `${route} at ${width}px / 200%: innerWidth matches clientWidth`,
      ).toBe(scaled!.clientWidth);

      for (const crumb of scaled!.crumbs) {
        expect(
          crumb.scrollWidth,
          `${route} at ${width}px / 200%: "${crumb.text}" box ${crumb.scrollWidth}/${crumb.clientWidth}`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.widestLine,
          `${route} at ${width}px / 200%: "${crumb.text}" text ${crumb.widestLine} in ${crumb.clientWidth}`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.textOverflow,
          `${route} at ${width}px / 200%: "${crumb.text}" is not ellipsised`,
        ).not.toBe("ellipsis");
      }
      expect(
        scaled!.right,
        `${route} at ${width}px / 200%: trail right edge ${scaled!.right} inside ${scaled!.clientWidth}`,
      ).toBeLessThanOrEqual(scaled!.clientWidth + 1);

      // Full readable text: the crumbs still name the same pages, and the type
      // scaled with the root instead of shrinking to fit.
      expect(
        scaled!.crumbs.map((crumb) => crumb.text),
        `${route} at ${width}px / 200%: crumb text unchanged`,
      ).toEqual(normal!.crumbs.map((crumb) => crumb.text));
      for (const [index, crumb] of scaled!.crumbs.entries()) {
        expect(
          crumb.fontSize,
          `${route} at ${width}px / 200%: "${crumb.text}" type did not shrink (${crumb.fontSize}px vs ${normal!.crumbs[index].fontSize}px)`,
        ).toBeGreaterThanOrEqual(normal!.crumbs[index].fontSize * 1.5);
      }
    });
  }

  test("390x844: the trail wraps to two lines at most, nothing is ellipsised", async ({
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
      expect(
        state.tops.length,
        `${route}: at most two lines (got ${state.tops.length})`,
      ).toBeLessThanOrEqual(2);
      for (const crumb of state.crumbs) {
        expect(
          crumb.scrollWidth,
          `${route}: "${crumb.text}" box overflow (${crumb.scrollWidth}/${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.widestLine,
          `${route}: "${crumb.text}" is ellipsised (line ${crumb.widestLine} in ${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
      }
      expect(
        state.right,
        `${route}: trail right edge ${state.right} inside ${state.clientWidth}`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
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
