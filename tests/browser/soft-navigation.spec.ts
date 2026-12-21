import { expect, test } from "@playwright/test";

const announcer = "[data-soft-navigation-announcer]";

async function visibleBodyHref(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return null;
    const anchors = [...main.querySelectorAll<HTMLAnchorElement>("a[href]")];
    for (const [index, anchor] of anchors.entries()) {
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const rect = anchor.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.top < 0 || rect.bottom > window.innerHeight) continue;
      const sameHref = anchors.filter(
        (candidate) => candidate.getAttribute("href") === href,
      );
      return { href, index: sameHref.indexOf(anchor) };
    }
    return null;
  });
}

test("soft navigation resets scroll, focuses main and announces", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const marks: { urlAt?: number; urlY?: number; scrollAt?: number } = {};
    (window as unknown as { __softNavMarks: typeof marks }).__softNavMarks = marks;
    const wrap = (original: History["pushState"]) =>
      function (this: History, ...args: Parameters<History["pushState"]>) {
        marks.urlAt = performance.now();
        marks.urlY = window.scrollY;
        return original.apply(this, args);
      };
    history.pushState = wrap(history.pushState);
    history.replaceState = wrap(history.replaceState);
    const tick = () => {
      if (marks.urlAt && marks.scrollAt === undefined && window.scrollY === 0) {
        marks.scrollAt = performance.now();
      }
      if (marks.scrollAt === undefined) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?cb=r342-soft");
    await expect(page.locator("main h1").first()).toBeVisible();

    // (1) A deep scrolled click lands at the top within 250 ms.
    await page.mouse.wheel(0, 2400);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeGreaterThan(1999);
    // R-837: the refocused homepage has link-less stretches (the finding
    // card body), so a fixed 2400px scroll can land with no visible in-body
    // link. Keep scrolling until one is on screen — the measured reset is
    // unaffected, only the click target moves.
    let target = await visibleBodyHref(page);
    for (let guard = 0; target === null && guard < 10; guard += 1) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(150);
      target = await visibleBodyHref(page);
    }
    expect(target, `visible in-body link at ${viewport.width}`).not.toBeNull();
    const before = page.url();
    // Activate the already-visible link without Playwright's own
    // scroll-into-view, so the measured offset is the visitor's.
    await page
      .locator(`main a[href="${target!.href}"]`)
      .nth(target!.index)
      .evaluate((element) => (element as HTMLElement).click());
    await page.waitForURL((url) => url.toString() !== before, { timeout: 15000 });
    await page.waitForFunction(() => window.scrollY === 0, undefined, {
      timeout: 2000,
    });
    const latency = await page.evaluate(() => {
      const marks = (window as unknown as {
        __softNavMarks: { urlAt?: number; urlY?: number; scrollAt?: number };
      }).__softNavMarks;
      return {
        latency:
          marks.scrollAt !== undefined && marks.urlAt !== undefined
            ? marks.scrollAt - marks.urlAt
            : Number.POSITIVE_INFINITY,
        scrollAtUrl: marks.urlY ?? 0,
      };
    });
    // The reset may land just before the URL commit (click-phase) — never
    // later than 250 ms after it.
    expect(
      latency.latency,
      `scroll reset latency at ${viewport.width}`,
    ).toBeLessThanOrEqual(250);
    const heading = (await page.locator("main h1").first().textContent())?.trim();
    const headingTop = await page
      .locator("main h1")
      .first()
      .evaluate((element) => element.getBoundingClientRect().top);
    expect(headingTop).toBeGreaterThanOrEqual(0);
    expect(headingTop).toBeLessThan(viewport.height);
    await expect(page.locator(announcer)).toContainText(heading ?? "");

    // (2) Keyboard Enter on an unmounting in-body link moves focus into main
    // and the live region carries the new heading.
    await page.goto("/?cb=r342-keyboard");
    await expect(page.locator("main h1").first()).toBeVisible();
    const keyboardTarget = await page.evaluate(() => {
      const main = document.querySelector("main");
      const anchor = main?.querySelector<HTMLAnchorElement>(
        'a[href^="/services/"]',
      );
      return anchor?.getAttribute("href") ?? null;
    });
    expect(keyboardTarget).not.toBeNull();
    let focused = false;
    for (let step = 0; step < 160 && !focused; step += 1) {
      await page.keyboard.press("Tab");
      focused = await page.evaluate(
        (href) => {
          const active = document.activeElement as HTMLAnchorElement | null;
          return active?.getAttribute?.("href") === href;
        },
        keyboardTarget,
      );
    }
    expect(focused, "in-body link reached by Tab").toBe(true);
    const beforeKeyboard = page.url();
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => url.toString() !== beforeKeyboard, {
      timeout: 15000,
    });
    const focusState = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return {
        inMain: !!active?.closest("main"),
        id: active?.id ?? "",
      };
    });
    expect(
      focusState.inMain || focusState.id === "main-content",
      `focus inside main at ${viewport.width}`,
    ).toBe(true);
    const newHeading = (await page.locator("main h1").first().textContent())?.trim();
    await expect(page.locator(announcer)).toContainText(newHeading ?? "");
    expect(await page.title(), "title changes").toContain("NextGridIT");
  }
});

test("soft navigation keeps hash and history contracts", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Hash clicks still scroll to their target, never to the top.
  await page.goto("/products/aegis-waf/?cb=r342-hash");
  await page.locator('main a[href="#walkthrough"]').first().click();
  await expect(page).toHaveURL(/#walkthrough$/);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBeGreaterThan(0);

  // Back restores the previous offset; Forward lands at the top.
  await page.goto("/?cb=r342-history");
  await page.mouse.wheel(0, 3200);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBeGreaterThan(2999);
  const deep = await page.evaluate(() => window.scrollY);
  const target = await visibleBodyHref(page);
  expect(target).not.toBeNull();
  // Activate the already-visible link in-page: Playwright's click would
  // scroll it into view first, and the visitor's real offset would be lost.
  await page
    .locator(`main a[href="${target!.href}"]`)
    .nth(target!.index)
    .evaluate((element) => (element as HTMLElement).click());
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 }).toBe(0);
  await page.goBack();
  expect(deep, "deep scroll").toBeGreaterThan(2999);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 })
    .toBeGreaterThan(2400);
  await page.goForward();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 }).toBe(0);

  // /contact/ keeps #brief and the booking entry.
  const contact = await page.request.get("/contact/?cb=r342-contact");
  expect(contact.status()).toBe(200);
  const body = await contact.text();
  expect(body).toContain('id="brief"');
  expect(body).not.toContain("bookings.cloud.microsoft");
});
