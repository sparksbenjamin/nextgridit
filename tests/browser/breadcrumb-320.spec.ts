import { expect, test } from "@playwright/test";

// R-545 (with R-546 and the small-viewport R-542 row): below 361 px the trail
// had to fit one line, so at 320x568 with root 200 % text every crumb was
// ellipsised — 24/24 items on the eight product pages and both crumbs on
// /privacy/. The trail now wraps there and every crumb keeps its full text.
// The 390 px one-line contract is untouched and asserted elsewhere.

type Crumb = {
  text: string;
  scrollWidth: number;
  clientWidth: number;
  widestLine: number;
  right: number;
  current: boolean;
  href: string | null;
};

type State = {
  navCount: number;
  crumbs: Crumb[];
  doc: { scrollWidth: number; clientWidth: number; innerWidth: number };
};

const read = (page: import("@playwright/test").Page): Promise<State> =>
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
    const nav = navs[0] as HTMLElement | undefined;
    if (!nav) {
      return {
        navCount: navs.length,
        crumbs: [] as Crumb[],
        doc: {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          innerWidth: window.innerWidth,
        },
      };
    }
    const nodes = ([...nav.children] as HTMLElement[]).filter(
      (element) =>
        element.getAttribute("aria-hidden") !== "true" &&
        element.textContent!.trim() !== "/",
    );
    const crumbs = nodes.map((element) => {
      // A scrollWidth check alone misses ellipsis (the box clips text that is
      // still present), so measure the laid-out text itself with a Range.
      const range = document.createRange();
      range.selectNodeContents(element);
      const widestLine = Math.max(
        0,
        ...[...range.getClientRects()].map((rect) => rect.width),
      );
      return {
        text: element.textContent!.trim(),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        widestLine: Math.round(widestLine),
        right: Math.round(element.getBoundingClientRect().right),
        current: element.getAttribute("aria-current") === "page",
        href: element.tagName === "A" ? element.getAttribute("href") : null,
      };
    });
    return {
      navCount: navs.length,
      crumbs,
      doc: {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        innerWidth: window.innerWidth,
      },
    };
  });

const PAGES = [
  "/products/aegis-ai-dlp/",
  "/products/aegis-api-mcp/",
  "/products/aegis-dns/",
  "/products/aegis-ssh-mcp/",
  "/products/aegis-waf/",
  "/products/dns-blocking/",
  "/products/exploit-detections/",
  "/products/exposure-intelligence/",
  "/case-studies/",
  "/privacy/",
];

test.describe("320x568 at root 200%: crumbs keep their full text", () => {
  test("nine trails: no crumb is ellipsised and the page stays 320 wide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const path of PAGES) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} status`).toBe(200);
      await page.evaluate(() => {
        document.documentElement.style.setProperty(
          "font-size",
          "32px",
          "important",
        );
      });
      await page.waitForTimeout(300);
      const state = await read(page);
      const label = `${path} at 320/200%`;

      expect(state.navCount, `${label}: one visible trail`).toBe(1);
      expect(state.crumbs[0].text, `${label}: Home first`).toBe("Home");
      expect(state.crumbs[0].href, `${label}: Home href`).toBe("/");

      for (const crumb of state.crumbs) {
        expect(
          crumb.scrollWidth,
          `${label}: "${crumb.text}" box overflow (${crumb.scrollWidth}/${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.widestLine,
          `${label}: "${crumb.text}" is ellipsised (line ${crumb.widestLine} in ${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(crumb.right, `${label}: "${crumb.text}" inside the viewport`)
          .toBeLessThanOrEqual(320);
      }

      expect(state.doc, `${label}: page stays 320 wide`).toEqual({
        scrollWidth: 320,
        clientWidth: 320,
        innerWidth: 320,
      });
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
      });
    }
  });

  test("/case-studies/ trailing crumb is a non-link with aria-current", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/case-studies/");
    const state = await read(page);
    expect(state.crumbs.map((crumb) => crumb.text)).toEqual([
      "Home",
      "Case Studies",
    ]);
    const last = state.crumbs[state.crumbs.length - 1];
    expect(last.href, "/case-studies/: trailing crumb is not a link").toBeNull();
    expect(
      last.current,
      "/case-studies/: trailing crumb carries aria-current",
    ).toBe(true);
  });

  test("every sampled trail ends in an aria-current non-link", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const samples = [
      "/privacy/",
      "/products/aegis-waf/",
      "/case-studies/msp-transition/",
      "/technologies/entra-id/",
      "/industries/medical-offices/",
      "/service-areas/seneca-sc/",
      "/services/hipaa-security-assessment/",
      "/about/",
      "/resources/policy-starter-kit/",
      "/guides/",
      "/faq/",
    ];
    for (const path of samples) {
      await page.goto(path);
      const state = await read(page);
      const last = state.crumbs[state.crumbs.length - 1];
      expect(last.href, `${path}: trailing crumb is not a link`).toBeNull();
      expect(last.current, `${path}: trailing crumb aria-current`).toBe(true);
    }
  });
});
