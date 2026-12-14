import { expect, test } from "@playwright/test";

// R-521: on the kit detail pages at 390 px with root 200 % text the breadcrumb
// trail overflowed — the middle label ("Policy Starter Kit") could not shrink,
// so the row ran to scrollWidth 404 on a 310 px shell and the document
// measured 444 against a 390 viewport.
const KIT_PAGES = [
  "/resources/policy-starter-kit/ai-acceptable-use-policy/",
  "/resources/policy-starter-kit/company-computer-use-policy/",
  "/resources/policy-starter-kit/employee-offboarding-access-checklist/",
  "/resources/policy-starter-kit/mobile-device-byod-policy/",
  "/resources/policy-starter-kit/msp-transition-checklist/",
  "/resources/policy-starter-kit/password-and-mfa-policy/",
  "/resources/policy-starter-kit/vendor-access-policy/",
] as const;

test.describe("kit detail breadcrumbs survive root-200% text at 390", () => {
  for (const path of KIT_PAGES) {
    test(`${path} at 390 x 200%`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const response = await page.goto(path);
      expect(response?.status(), `${path} status`).toBe(200);

      await page.evaluate(() => {
        document.documentElement.style.setProperty("font-size", "32px", "important");
      });
      await page.waitForTimeout(200);

      const measured = await page.evaluate(() => {
        const doc = document.documentElement;
        const nav = document.querySelector<HTMLElement>("main nav.breadcrumbs");
        const offenders: string[] = [];
        if (nav) {
          for (const child of [...nav.children]) {
            if (child.getAttribute("aria-hidden") === "true") continue;
            const rect = child.getBoundingClientRect();
            if (rect.right <= 390) continue;
            // Allowed only inside an explicit horizontal scroller.
            let node: HTMLElement | null = child.parentElement;
            let scroller = false;
            while (node) {
              const style = getComputedStyle(node);
              if (/(auto|scroll)/.test(style.overflowX)) {
                scroller = true;
                break;
              }
              node = node.parentElement;
            }
            if (!scroller) {
              offenders.push(
                `${child.textContent!.trim()} right ${Math.round(rect.right)}`,
              );
            }
          }
        }
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          innerWidth: window.innerWidth,
          navRight: nav ? Math.round(nav.getBoundingClientRect().right) : null,
          navScrollWidth: nav ? nav.scrollWidth : null,
          offenders,
          crumbs: nav
            ? [...nav.children].filter(
                (child) =>
                  child.getAttribute("aria-hidden") !== "true" &&
                  child.textContent!.trim() !== "/",
              ).length
            : 0,
        };
      });

      expect(measured.scrollWidth, `${path}: document scrollWidth`).toBe(390);
      expect(measured.clientWidth, `${path}: document clientWidth`).toBe(390);
      expect(measured.innerWidth, `${path}: innerWidth`).toBe(390);
      expect(measured.offenders, `${path}: crumbs past the viewport`).toEqual([]);
      expect(measured.crumbs, `${path}: four-crumb trail`).toBe(4);
    });
  }

  test("the 100% trail contract is unchanged", async ({ page, request }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of KIT_PAGES) {
      await page.goto(path);
      const state = await page.evaluate(() => {
        const navs = [
          ...document.querySelectorAll('main nav[aria-label*="breadcrumb" i]'),
        ].filter((nav) => {
          const box = nav.getBoundingClientRect();
          return box.height > 0 && box.width > 0;
        });
        if (navs.length !== 1) {
          // Full shape on the failure path so the assertions report the count.
          return {
            navCount: navs.length,
            crumbs: 0,
            tops: [] as number[],
            right: 0,
            clientWidth: document.documentElement.clientWidth,
            links: [] as Array<string | null>,
          };
        }
        const nav = navs[0] as HTMLElement;
        const crumbs = [...nav.children].filter(
          (child) =>
            child.getAttribute("aria-hidden") !== "true" &&
            child.textContent!.trim() !== "/",
        );
        return {
          navCount: 1,
          crumbs: crumbs.length,
          tops: [...new Set(crumbs.map((c) => Math.round(c.getBoundingClientRect().top)))],
          measured: crumbs.map((c) => {
            // R-549: the 100 % contract is now "whole label on at most two
            // lines", so measure the laid-out text as well as the box.
            const range = document.createRange();
            range.selectNodeContents(c);
            return {
              text: c.textContent!.trim(),
              scrollWidth: c.scrollWidth,
              clientWidth: c.clientWidth,
              widestLine: Math.round(
                Math.max(0, ...[...range.getClientRects()].map((r) => r.width)),
              ),
            };
          }),
          right: Math.round(nav.getBoundingClientRect().right),
          clientWidth: document.documentElement.clientWidth,
          links: crumbs.map((c) =>
            c.tagName === "A" ? c.getAttribute("href") : null,
          ),
        };
      });
      expect(state.navCount, `${path}: one trail`).toBe(1);
      expect(state.crumbs, `${path}: four crumbs`).toBe(4);
      // R-549 supersedes the one-line-only contract: the trail wraps to two
      // lines at most and no crumb is ellipsised.
      expect(
        state.tops.length,
        `${path}: at most two lines (got ${state.tops.length})`,
      ).toBeLessThanOrEqual(2);
      for (const crumb of state.measured!) {
        expect(
          crumb.scrollWidth,
          `${path}: "${crumb.text}" box overflow`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
        expect(
          crumb.widestLine,
          `${path}: "${crumb.text}" is ellipsised (${crumb.widestLine}/${crumb.clientWidth})`,
        ).toBeLessThanOrEqual(crumb.clientWidth + 1);
      }
      expect(state.right, `${path}: inside the viewport`).toBeLessThanOrEqual(
        state.clientWidth + 1,
      );
      expect(state.links![0], `${path}: Home link`).toBe("/");
      expect(
        state.links![state.links!.length - 1],
        `${path}: trailing crumb is not a link`,
      ).toBeNull();
    }
    const home = await request.get("/", { maxRedirects: 0 });
    expect(home.status(), "Home 200").toBe(200);
  });
});
