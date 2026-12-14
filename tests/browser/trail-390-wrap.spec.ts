import { expect, test } from "@playwright/test";

// R-549: three routes measured live on 1da477e still truncated labels at
// 390x844 because the phone band kept the trail on one row by shrinking and
// ellipsising crumbs — /resources/policy-starter-kit/ai-acceptable-use-policy/
// (Home 34/27, Resources 63/51, Policy Starter Kit 102/82, AI Acceptable Use
// Policy 148/119), /guides/hipaa-security-assessment-checklist/ (trailing
// 339/248) and /industries/medical-offices/ (trailing 247/219). The band now
// wraps instead, so this case measures the whole crumb, not just its box.

const ROUTES = [
  "/resources/policy-starter-kit/ai-acceptable-use-policy/",
  "/guides/hipaa-security-assessment-checklist/",
  "/industries/medical-offices/",
];

test.describe("390x844 trails wrap instead of truncating", () => {
  test("the three filed routes show whole labels on at most two lines", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ROUTES) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} status`).toBe(200);
      const state = await page.evaluate(() => {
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
        const doc = document.documentElement;
        const nav = navs[0] as HTMLElement | undefined;
        if (!nav) {
          return {
            navCount: navs.length,
            crumbs: [] as Array<{
              text: string;
              scrollWidth: number;
              clientWidth: number;
              widestLine: number;
              right: number;
              current: boolean;
            }>,
            lines: 0,
            navRight: 0,
            clientWidth: doc.clientWidth,
          };
        }
        const nodes = ([...nav.children] as HTMLElement[]).filter(
          (element) =>
            element.getAttribute("aria-hidden") !== "true" &&
            element.textContent!.trim() !== "/",
        );
        return {
          navCount: navs.length,
          crumbs: nodes.map((element) => {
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
            };
          }),
          lines: new Set(
            nodes.map((element) =>
              Math.round(element.getBoundingClientRect().top),
            ),
          ).size,
          navRight: Math.round(nav.getBoundingClientRect().right),
          clientWidth: doc.clientWidth,
        };
      });

      expect(state.navCount, `${route}: one visible trail`).toBe(1);
      expect(state.crumbs.length, `${route}: trail has crumbs`).toBeGreaterThan(
        1,
      );
      expect(
        state.lines,
        `${route}: at most two lines (got ${state.lines})`,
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
        expect(crumb.right, `${route}: "${crumb.text}" inside the viewport`)
          .toBeLessThanOrEqual(390);
      }
      expect(
        state.navRight,
        `${route}: trail right edge inside the viewport`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
      const last = state.crumbs[state.crumbs.length - 1];
      expect(last.current, `${route}: trailing crumb aria-current`).toBe(true);
    }
  });
});
