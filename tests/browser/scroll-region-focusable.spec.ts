import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// R-741 / R-744: `pre.product-code` is an `overflow-x: auto` scroll container. axe's
// `scrollable-region-focusable` (serious; WCAG 2.1.1 Keyboard and 2.1.3 Keyboard
// (No Exception)) fires on a scrollable region that is not keyboard reachable, and it
// fired on all six cells: three product pages at 390x844 and 320x568.
//
// The fix is one shared component (src/components/products/ProductCode.tsx) that
// renders the same <pre class="product-code"> with tabindex="0"; the site-wide
// :focus-visible rule paints a 3px accent ring. Nothing about the layout, the copy or
// the horizontal scroll changes.
//
// This spec runs in the Chromium suite and, through playwright.webkit.config.ts, in a
// small WebKit-only run — the brief keeps WebKit out of the ~305-case default suite.

const PAGES = ["/products/aegis-api-mcp/", "/products/dns-blocking/", "/products/aegis-dns/"] as const;
const WIDTHS = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
] as const;

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// axe-core is a dependency; read the built file straight from node_modules so the
// injection does not depend on module interop in the transpiled suite.
const axeSource = readFileSync(
  path.join(process.cwd(), "node_modules", "axe-core", "axe.min.js"),
  "utf8",
);

// The pages ship a strict CSP (script-src without unsafe-inline), so an injected
// <script> tag can be refused; Playwright's evaluate goes through the engine's own
// runtime and is not subject to the page's CSP.
async function injectAxe(page: Page) {
  await page.evaluate(axeSource);
}

type AxeNode = { target: string[] };
async function scrollableRegionNodes(page: Page): Promise<AxeNode[]> {
  return page.evaluate(async (tags) => {
    // @ts-expect-error axe is injected at runtime
    const results = await window.axe.run(document, { runOnly: { type: "tag", values: tags } });
    return results.violations
      .filter((violation: { id: string }) => violation.id === "scrollable-region-focusable")
      .flatMap((violation: { nodes: AxeNode[] }) => violation.nodes);
  }, AXE_TAGS);
}

// Tab until the code block has focus. The page has its usual focusables ahead of it
// (skip link, header, nav, in-body links), so the walk is bounded rather than fixed.
async function tabToCode(page: Page, selector: string, limit = 80) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let step = 0; step < limit; step += 1) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate((sel) => {
      const active = document.activeElement;
      const target = document.querySelector(sel);
      return Boolean(active && target && active === target);
    }, selector);
    if (hit) return step + 1;
  }
  return 0;
}

test.describe("R-741 scrollable code regions", () => {
  for (const { width, height } of WIDTHS) {
    test(`axe finds no scrollable-region-focusable node and the code block is operable at ${width}px`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height });

      for (const path of PAGES) {
        await page.goto(`${path}?cb=r741-${width}`, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await injectAxe(page);

        const nodes = await scrollableRegionNodes(page);
        expect(
          nodes.map((node) => node.target.join(" ")),
          `${path} at ${width}: scrollable-region-focusable nodes`,
        ).toEqual([]);

        const selector = "main pre.product-code";
        const box = await page.evaluate((sel) => {
          const element = document.querySelector(sel);
          if (!element) return null;
          return {
            tabindex: element.getAttribute("tabindex"),
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
          };
        }, selector);
        expect(box, `${path} has a pre.product-code`).not.toBeNull();
        expect(box!.tabindex, `${path} code block carries tabindex=0`).toBe("0");
        expect(
          box!.scrollWidth,
          `${path} at ${width} keeps its horizontal overflow`,
        ).toBeGreaterThan(box!.clientWidth);

        const tabs = await tabToCode(page, selector);
        expect(tabs, `${path} at ${width}: Tab reaches the code block`).toBeGreaterThan(0);

        const focusPaint = await page.evaluate((sel) => {
          const element = document.querySelector(sel) as HTMLElement;
          const style = getComputedStyle(element);
          return {
            outlineStyle: style.outlineStyle,
            outlineWidth: Number.parseFloat(style.outlineWidth),
            focused: document.activeElement === element,
          };
        }, selector);
        expect(focusPaint.focused, `${path} at ${width}: the code block holds focus`).toBe(true);
        expect(focusPaint.outlineStyle, `${path} at ${width}: the focus ring is painted`).not.toBe("none");
        expect(focusPaint.outlineWidth, `${path} at ${width}: focus ring is at least 3px`).toBeGreaterThanOrEqual(3);

        const before = await page.evaluate((sel) => document.querySelector(sel)!.scrollLeft, selector);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(200);
        const after = await page.evaluate((sel) => document.querySelector(sel)!.scrollLeft, selector);
        expect(after, `${path} at ${width}: ArrowRight scrolls the code block`).toBeGreaterThan(before);
      }
    });
  }
});
