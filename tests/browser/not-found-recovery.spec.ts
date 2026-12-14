import { expect, test } from "@playwright/test";

// R-548: the 404's only in-body paths were /services/, / and /contact/. An
// external entry that lands on an unknown path had no one-hop route to the
// product family, so the page now carries a visible /products/ path. This case
// asserts the recovery surface on a real unknown route: a genuine 404, all four
// in-body paths, one h1, one noindex, and containment at both phone widths with
// root 200 % text.

const UNKNOWN = "/r548-unknown-entry-check/";

type State = {
  status: number | undefined;
  paths: string[];
  productsLinks: number;
  h1: number;
  noindex: number;
  doc: { scrollWidth: number; clientWidth: number; innerWidth: number };
  overflow: Array<{ tag: string; text: string; right: number }>;
};

async function read(page: import("@playwright/test").Page): Promise<State> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const nav = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;
    const main = document.querySelector("main") || document.body;
    const links = [...main.querySelectorAll("a[href]")];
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
    const clientWidth = doc.clientWidth;
    const overflow = ([...main.querySelectorAll("*")] as HTMLElement[])
      .filter((element) => visible(element))
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        text: (element.textContent || "").trim().slice(0, 40),
        right: Math.round(element.getBoundingClientRect().right),
      }))
      .filter((entry) => entry.right > clientWidth + 1);
    return {
      status: nav && nav.responseStatus ? nav.responseStatus : undefined,
      paths: links.map((link) => link.getAttribute("href") || ""),
      productsLinks: links.filter((link) => {
        const href = link.getAttribute("href") || "";
        return (
          (href === "/products/" || href.startsWith("/products/")) &&
          visible(link)
        );
      }).length,
      h1: document.querySelectorAll("main h1, body h1").length,
      noindex: document.querySelectorAll(
        'meta[name="robots"][content*="noindex"]',
      ).length,
      doc: {
        scrollWidth: doc.scrollWidth,
        clientWidth,
        innerWidth: window.innerWidth,
      },
      overflow,
    };
  });
}

test.describe("404 keeps a visible product recovery path", () => {
  test("unknown route: 404 status, four in-body paths, one h1, one noindex", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const response = await page.goto(UNKNOWN);
    expect(response?.status(), `${UNKNOWN} status`).toBe(404);
    const state = await read(page);

    expect(state.status, "navigation responseStatus").toBe(404);
    expect(state.productsLinks, "visible /products/ path").toBeGreaterThanOrEqual(
      1,
    );
    for (const path of ["/", "/services/", "/contact/"]) {
      expect(state.paths, `${path} still present`).toContain(path);
    }
    expect(state.h1, "exactly one h1").toBe(1);
    expect(state.noindex, "exactly one noindex").toBe(1);
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    test(`unknown route at ${viewport.width}x${viewport.height} with root 200% stays contained`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const response = await page.goto(UNKNOWN + "?cb=r548-" + Date.now());
      expect(response?.status(), `${UNKNOWN} status`).toBe(404);
      await page.evaluate(() => {
        document.documentElement.style.setProperty(
          "font-size",
          "32px",
          "important",
        );
      });
      await page.waitForTimeout(300);
      const state = await read(page);
      const label = `${viewport.width}x${viewport.height} at root 200%`;

      expect(state.doc, `${label}: document containment`).toEqual({
        scrollWidth: viewport.width,
        clientWidth: viewport.width,
        innerWidth: viewport.width,
      });
      expect(state.overflow, `${label}: no main child past the viewport`).toEqual(
        [],
      );
      expect(state.productsLinks, `${label}: /products/ path visible`).toBeGreaterThanOrEqual(1);
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
    });
  }
});
