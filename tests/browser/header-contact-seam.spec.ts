import { expect, test } from "@playwright/test";

// R-393: between the drawer handoff (~1319 px, media) and the container width
// where the CTA returns (<89em → shown), the header rendered neither
// `a.header-cta` nor `.menu-trigger`, so a 1320–1438 px window (a 1366 laptop)
// had no contact control at all. The 1280/1319 drawer and the 1439/1440 CTA
// states must be unchanged.
//

const CONTACT_SELECTOR =
  'header a[href="/contact/#brief"], header a[href="/contact/"], header .menu-trigger';

const visibleControls = (page: import("@playwright/test").Page) =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return (
          r.width > 2 &&
          r.height > 2 &&
          s.display !== "none" &&
          s.visibility !== "hidden"
        );
      })
      .map((el) => ({
        tag: el.tagName + "." + String(el.className),
        right: el.getBoundingClientRect().right,
      }));
  }, CONTACT_SELECTOR);

test.describe("R-393 header contact seam", () => {
  // R-458: from 1320 up the desktop nav is the header's affordance and the
  // drawer trigger is hidden, so the "one visible contact control" guarantee
  // applies at the drawer widths and from the width where the CTA returns —
  // 1320-1423 carries the nav and no header contact control, which is the state
  // R-458 asked for.
  // R-465 moved the CTA's return to 1440 (fourteen labels need the wider row),
  // so 1439 no longer carries a header contact control.
  const widths = [1280, 1319, 1440];

  for (const width of widths) {
    test(`at ${width}px the header always renders one visible contact control`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-seam");
      await page.evaluate(() => document.fonts.ready);

      const controls = await visibleControls(page);
      const label = `${width}px controls: ${JSON.stringify(controls.map((c) => c.tag))}`;
      expect(controls.length, label).toBeGreaterThanOrEqual(1);
      for (const control of controls) {
        expect(control.right, `${label} right edge ${control.right}`).toBeLessThan(
          width,
        );
      }

      const widthsNow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      }));
      expect(widthsNow, `${width}px width equality`).toEqual({
        scroll: width,
        client: width,
        inner: width,
      });
    });
  }

  test("the trigger and the desktop nav are exclusive states", async ({
    page,
  }) => {
    // R-458: 1320 and 1366 used to show both — 13 desktop links plus a live
    // 44x44 trigger that opened the drawer. Exactly one state may be live.
    for (const width of [1280, 1319, 1320, 1366, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r458-exclusive");
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate(() => {
        const visible = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return false;
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return (
            box.width > 2 &&
            box.height > 2 &&
            style.display !== "none" &&
            style.visibility !== "hidden"
          );
        };
        return {
          nav: visible("header nav.desktop-nav"),
          trigger: visible("header .menu-trigger"),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(
        state.trigger,
        `${width}px: the drawer trigger is live only below 1320`,
      ).toBe(width < 1320);
      expect(
        state.nav,
        `${width}px: the desktop nav is live from 1320 up`,
      ).toBe(width >= 1320);
      expect(
        state.scrollWidth,
        `${width}px: no horizontal overflow`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }
  });

  test("the 1280/1319 drawer and 1439/1440 CTA states are unchanged", async ({
    page,
  }) => {
    for (const width of [1280, 1319]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-drawer");
      await page.evaluate(() => document.fonts.ready);
      const trigger = await page
        .locator("header .menu-trigger")
        .evaluate((el) => getComputedStyle(el).display);
      expect(trigger, `${width}px keeps the drawer trigger`).not.toBe("none");
    }
    for (const width of [1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/?cb=r393-cta");
      await page.evaluate(() => document.fonts.ready);
      const cta = await page
        .locator("header a.header-cta")
        .evaluate((el) => getComputedStyle(el).display);
      expect(cta, `${width}px keeps the header CTA`).not.toBe("none");
    }
  });
});

test.describe("R-465 eighth destination and R-466 no-JS containment", () => {
  test("case studies is a live desktop destination and the states stay exclusive", async ({
    page,
  }) => {
    for (const [width, height] of [
      [1280, 900],
      [1319, 900],
      [1320, 900],
      [1366, 900],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate(() => {
        const visible = (element: Element | null) => {
          if (!element) return false;
          const box = element.getBoundingClientRect();
          return (
            box.width > 2 &&
            box.height > 2 &&
            getComputedStyle(element).display !== "none"
          );
        };
        const nav = document.querySelector("header nav.desktop-nav");
        const links = nav ? [...nav.querySelectorAll("a")].filter(visible) : [];
        const cta = document.querySelector("header .header-cta");
        const ctaBox = cta && visible(cta) ? cta.getBoundingClientRect() : null;
        const lastLink = links[links.length - 1];
        return {
          nav: visible(nav),
          trigger: visible(document.querySelector("header .menu-trigger")),
          caseStudies: links.filter(
            (link) => link.getAttribute("href") === "/case-studies/",
          ).length,
          overlap:
            ctaBox && lastLink
              ? lastLink.getBoundingClientRect().right > ctaBox.left
              : false,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(state.trigger, `${width}px: trigger only below 1320`).toBe(
        width < 1320,
      );
      expect(state.nav, `${width}px: desktop nav from 1320 up`).toBe(
        width >= 1320,
      );
      if (state.nav) {
        expect(
          state.caseStudies,
          `${width}px: exactly one visible Case studies destination`,
        ).toBe(1);
      }
      expect(state.overlap, `${width}px: nav clears the CTA`).toBe(false);
      expect(
        state.scrollWidth,
        `${width}px: no horizontal overflow`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }

    const destination = await page.request.get("/case-studies/", {
      maxRedirects: 0,
    });
    expect(destination.status(), "/case-studies/ returns 200").toBe(200);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const zoomed = await page.evaluate(() => {
      const visible = (selector: string) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return false;
        const box = element.getBoundingClientRect();
        return (
          box.width > 2 &&
          box.height > 2 &&
          getComputedStyle(element).display !== "none"
        );
      };
      return {
        nav: visible(".desktop-nav"),
        trigger: visible(".menu-trigger"),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(
      zoomed.nav && zoomed.trigger,
      "1440 at 200%: never both header states",
    ).toBe(false);
    expect(
      zoomed.nav || zoomed.trigger,
      "1440 at 200%: one affordance survives",
    ).toBe(true);
    expect(
      zoomed.scrollWidth,
      "1440 at 200%: no horizontal overflow",
    ).toBeLessThanOrEqual(zoomed.innerWidth);
  });

  test("without JavaScript the sticky header stays short and the page fits", async ({
    browser,
  }) => {
    // javaScriptEnabled:false is the suite's existing JS-off shape and is
    // equivalent to Emulation.setScriptExecutionDisabled plus blocked *.js/*.mjs.
    const at390 = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page390 = await at390.newPage();
    await page390.goto("/");
    await page390.evaluate(() => document.fonts.ready);
    const short = await page390.evaluate(() => {
      const header = document.querySelector("header")!;
      const nav = document.querySelector<HTMLDetailsElement>(".noscript-nav");
      const main = document.querySelector("main")!;
      return {
        headerHeight: Math.round(header.getBoundingClientRect().height),
        navPresent: Boolean(nav),
        navOpen: nav ? nav.hasAttribute("open") : null,
        mainTop: Math.round(main.getBoundingClientRect().top),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(short.navPresent, "390 JS-off: the static nav exists").toBe(true);
    expect(short.navOpen, "390 JS-off: it starts collapsed").toBe(false);
    expect(
      short.headerHeight,
      `390 JS-off: sticky header ${short.headerHeight}px stays at or under 120px`,
    ).toBeLessThanOrEqual(120);
    expect(
      short.mainTop,
      "390 JS-off: main starts below the header, not under it",
    ).toBeGreaterThanOrEqual(short.headerHeight - 1);
    expect(
      short.scrollWidth,
      "390 JS-off: no horizontal overflow",
    ).toBeLessThanOrEqual(short.innerWidth);
    await at390.close();

    const at320 = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 320, height: 568 },
    });
    const page320 = await at320.newPage();
    for (const path of ["/", "/services/", "/contact/"]) {
      await page320.goto(path);
      await page320.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const state = await page320.evaluate(() => ({
        headerHeight: Math.round(
          document.querySelector("header")!.getBoundingClientRect().height,
        ),
        mainTop: Math.round(
          document.querySelector("main")!.getBoundingClientRect().top,
        ),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      }));
      expect(
        state.headerHeight,
        `${path} at 320/200%: header shorter than the viewport`,
      ).toBeLessThan(state.viewportHeight);
      expect(
        state.mainTop,
        `${path} at 320/200%: main starts inside the first screen`,
      ).toBeLessThan(state.viewportHeight);
      expect(
        state.scrollWidth,
        `${path} at 320/200%: no horizontal overflow`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }
    await at320.close();

    const at1440 = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const page1440 = await at1440.newPage();
    await page1440.goto("/");
    const desktop = await page1440.evaluate(() => {
      const nav = document.querySelector(".noscript-nav");
      return {
        headerHeight: Math.round(
          document.querySelector("header")!.getBoundingClientRect().height,
        ),
        staticNavVisible: nav ? nav.getBoundingClientRect().height > 2 : false,
      };
    });
    expect(
      desktop.headerHeight,
      "1440 JS-off: the inline header row stays about 81px",
    ).toBeLessThanOrEqual(90);
    expect(
      desktop.staticNavVisible,
      "1440 JS-off: the static nav gives way to the inline row",
    ).toBe(false);
    await at1440.close();
  });
});
