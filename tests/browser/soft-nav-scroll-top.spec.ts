import { expect, test } from "@playwright/test";

// R-708: a soft navigation from / to /services/ or /labs/ left the viewport
// 22 px down at 1440x900 (10 px at 390x844) while a cold load of the same URL
// sat at 0 — enough to push the breadcrumb fully behind the 81 px sticky header
// and out of the hit-test. Focusing #main-content after the route commit was
// landing the window on that element's 112 px scroll margin against a box top of
// 59 px. The forward branch now re-asserts the top for a few frames and stands
// down on any visitor scroll.
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

const HOPS = [
  { label: "header Services", selector: 'header.site-header a[href="/services/"]' },
  { label: "footer NextGrid Labs", selector: 'footer a[href="/labs/"]' },
] as const;

for (const { width, height } of WIDTHS) {
  for (const hop of HOPS) {
    test(`soft navigation to ${hop.label} lands at the top at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const cold = await page.goto("/");
      expect(cold?.status(), "cold /").toBe(200);
      await page.evaluate(() => document.fonts.ready);

      await expect(
        page.locator(hop.selector).first(),
        `${hop.label} exists`,
      ).toHaveCount(1);
      // At 390 px the header is in drawer mode: the desktop nav row is still in
      // the DOM but hidden, and the same anchor lives in the drawer. Open the
      // drawer, then click whichever instance is actually visible.
      const direct = page.locator(`${hop.selector}:visible`).first();
      // R-720: on the desktop row the hub links sit under the "More"
      // disclosure, so open it before falling back to the drawer.
      const more = page.locator("header.site-header .nav-more > summary");
      if ((await direct.count()) === 0 && (await more.isVisible())) {
        await more.click();
      }
      if ((await page.locator(`${hop.selector}:visible`).count()) === 0) {
        const trigger = page.locator("header.site-header .menu-trigger");
        await expect(trigger, "drawer trigger present").toBeVisible();
        await trigger.click();
        await expect(
          page.locator("#mobile-navigation"),
          "drawer opened",
        ).not.toHaveAttribute("inert", "");
      }
      const link = page.locator(`${hop.selector}:visible`).first();
      await expect(link, `${hop.label} reachable`).toBeVisible();
      await link.click();
      await page.waitForLoadState("load");
      await page.waitForTimeout(700);

      const state = await page.evaluate(() => {
        const header = document.querySelector("header.site-header")!;
        const crumbs = document.querySelector("nav.breadcrumbs");
        const headerBottom = header.getBoundingClientRect().bottom;
        const crumb = crumbs?.querySelector("a, span") ?? null;
        const rect = crumb?.getBoundingClientRect() ?? null;
        const hit = rect
          ? document.elementFromPoint(
              rect.left + rect.width / 2,
              rect.top + rect.height / 2,
            )
          : null;
        return {
          scrollY: Math.round(window.scrollY),
          headerBottom: Math.round(headerBottom * 10) / 10,
          crumbTop: rect ? Math.round(rect.top * 10) / 10 : null,
          crumbText: (crumb?.textContent ?? "").trim(),
          hitInHeader: !!hit?.closest?.("header.site-header"),
          hitTag: hit?.tagName ?? null,
        };
      });

      expect(state.scrollY, `${hop.label}: window is at the top`).toBe(0);
      expect(state.crumbTop, `${hop.label}: breadcrumb rendered`).not.toBeNull();
      expect(
        state.crumbTop!,
        `${hop.label}: breadcrumb clears the header (${state.crumbTop} >= ${state.headerBottom})`,
      ).toBeGreaterThanOrEqual(state.headerBottom);
      expect(
        state.hitInHeader,
        `${hop.label}: the crumb is hit-testable outside the header (saw ${state.hitTag})`,
      ).toBe(false);
    });
  }
}

test("R-708 regressions: services, products and the contact hold", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const services = await page.goto("/services/");
  expect(services?.status(), "/services/").toBe(200);
  expect(
    await page.locator("main .service-card").count(),
    "twenty-one service cards",
  ).toBe(21);

  const products = await page.goto("/products/");
  expect(products?.status(), "/products/").toBe(200);
  expect(
    await page.locator("main .product-card").count(),
    "seven products (Exploit Detections moved to Labs)",
  ).toBe(7);

  const contact = await page.goto("/contact/");
  expect(contact?.status(), "/contact/").toBe(200);
  expect(await page.locator("#brief").count(), "one #brief").toBe(1);
  expect(await page.locator("#book-tab").count(), "no #book-tab (R-841)").toBe(0);
  const body = await page.evaluate(() => document.body.innerText);
  // R-720: the brief form delivers (Ben, 2026-12-16), so the page must no
  // longer warn that it does not.
  expect(body, 'contact no longer says "not delivering yet"').not.toContain(
    "not delivering yet",
  );

  const getContact = await page.request.get("/api/contact");
  expect(getContact.status(), "GET /api/contact").toBe(405);
  expect(getContact.headers()["allow"]).toBe("OPTIONS, POST");
  const postContact = await page.request.post("/api/contact", {
    failOnStatusCode: false,
  });
  expect(
    [400, 415].includes(postContact.status()),
    `bodyless POST stays a validation rejection (saw ${postContact.status()})`,
  ).toBe(true);
});
