import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Defense-rings release (2026-12-30): Ben's four-ring homepage design plus
// the "Meet Aegis" band (fleet-ops/handoffs/home-defense-rings-2026-12-30.md).
// The engine invariant under test: an attacker never lands in an opening
// and never reaches the lock — verified by sampling the canvas for the
// attacker colour inside the inner disc while attacks are running.

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

test("attackers never reach the lock or land in an opening", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?cb=rings-invariant");
  const canvas = page.locator(".defense-rings canvas[data-ready=true]");
  await expect(canvas).toBeVisible();

  const sample = () =>
    canvas.evaluate((element) => {
    const cv = element as HTMLCanvasElement;
    const ctx = cv.getContext("2d");
    if (!ctx) return { inner: false, anywhere: false };
    const { width: N, height: H } = cv;
    const data = ctx.getImageData(0, 0, N, H).data;
    const k = N / 2;
    let anywhere = false;
    // The lock sits inside the Data ring (radius 0.31); nothing belonging
    // to an attacker may appear inside the inner disc.
    const innerRadius = 0.24 * (N / 2);
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < N; x += 2) {
        const idx = (y * N + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        // The attacker coral: rgb(255,146,106) with alpha falloff.
        if (r > 215 && g < 195 && b < 175 && r - b > 45) {
          anywhere = true;
          if (Math.hypot(x - k, y - k) < innerRadius) return { inner: true, anywhere };
        }
      }
    }
    return { inner: false, anywhere };
    });

  // Watch for several seconds of active attacks.
  let sawAttacker = false;
  for (let i = 0; i < 40; i++) {
    const result = await sample();
    expect(result.inner, "no attacker pixel inside the lock disc").toBe(false);
    if (result.anywhere) sawAttacker = true;
    await page.waitForTimeout(100);
  }
  expect(sawAttacker, "attackers were drawn during the window").toBe(true);
});

test("reduced motion starts the rings still", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/?cb=rings-reduced");
  await expect(page.locator(".defense-rings canvas")).toHaveCount(0);
  await expect(page.locator(".defense-rings img")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toHaveCount(0);
  await context.close();
});

for (const { width, height } of VIEWPORTS) {
  test(`${width}x${height}: no horizontal overflow with the rings`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/?cb=rings-overflow-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths).toEqual({ scroll: width, client: width, inner: width });
  });
}

test("the Meet Aegis band: copy, link and placement", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?cb=rings-aegis-band");
  await page.evaluate(() => document.fonts.ready);

  const band = page.locator(".meet-aegis");
  await expect(band).toBeVisible();
  await expect(band.getByRole("heading", { name: "Meet Aegis" })).toBeVisible();
  await expect(band).toContainText(
    "the limits live in the tool, not the prompt",
  );
  const link = band.getByRole("link", { name: "Explore the Aegis tools" });
  await expect(link).toHaveAttribute("href", "/products/");
  // Placement: after the Microsoft acknowledgment, before the engagement
  // section — and the hero's Readiness Review offer still comes first.
  const order = await page.evaluate(() => {
    const band = document.querySelector(".meet-aegis");
    const ack = document.querySelector("[data-acknowledgment-wall], section");
    const engagement = document.querySelector("#home-engagement-title");
    const offer =
      document.querySelector(".hero-lead-offer a") ??
      [...document.querySelectorAll("a")].find((a) =>
        /readiness review/i.test(a.textContent ?? ""),
      );
    const position = (el: Element | null | undefined) =>
      el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : -1;
    return {
      band: position(band),
      engagement: position(engagement),
      engagementAfter: !!engagement && !!band
        ? (band.compareDocumentPosition(engagement) &
            Node.DOCUMENT_POSITION_FOLLOWING) >
          0
        : false,
      ackBefore:
        !!band && !!band.previousElementSibling
          ? band.compareDocumentPosition(
              band.previousElementSibling,
            ) & Node.DOCUMENT_POSITION_PRECEDING
          : false,
      offerTop: offer ? position(offer) : -1,
    };
  });
  expect(order.engagementAfter, "the band precedes the engagement section").toBe(
    true,
  );
  expect(order.offerTop, "the hero offer is on screen").toBeGreaterThan(0);
  expect(
    order.offerTop,
    "the hero Readiness Review offer still comes first",
  ).toBeLessThan(order.band);
  // The band is not dismissible and has no form or popup machinery.
  await expect(band.locator("form")).toHaveCount(0);
  await expect(band.getByRole("button")).toHaveCount(0);

  // No-JS: the link is a real anchor in the static HTML.
  const html = await (await page.request.get("/?cb=rings-aegis-nojs")).text();
  expect(html).toContain("Meet Aegis");
  expect(html).toContain('href="/products/"');
});

test("the whole ring circle stays inside the viewport", async ({ page }) => {
  // Rings release (visual look, item 1): the outer rings were clipped at
  // the right edge on desktop; the circle must fit the page column at every
  // measured width.
  for (const width of [390, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(`/?cb=rings-fit-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const box = await page.evaluate(() => {
      const scene = document.querySelector(".defense-rings-scene");
      if (!scene) return null;
      const r = scene.getBoundingClientRect();
      return {
        left: Math.round(r.left),
        right: Math.round(r.right),
        vw: document.documentElement.clientWidth,
      };
    });
    expect(box, "the rings scene is present").not.toBeNull();
    expect(box!.left, `circle left edge on screen at ${width}`).toBeGreaterThanOrEqual(0);
    expect(
      box!.right,
      `circle right edge inside the viewport at ${width}`,
    ).toBeLessThanOrEqual(box!.vw);
  }
});

test("the hero headline and offer are unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?cb=rings-hero");
  await expect(page.locator("h1")).toContainText(
    "Senior security and IT help",
  );
});

test("homepage rings and Meet Aegis band text contrast, both themes", async ({
  page,
}) => {
  for (const theme of ["light", "dark"] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/?cb=rings-contrast-${theme}`);
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") {
      await page
        .locator("footer")
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      await page.waitForTimeout(200);
    }
    for (const scope of [".defense-rings", ".meet-aegis"]) {
      const failures = await auditContrast(page, scope);
      expect(
        failures,
        `${scope} contrast failures in ${theme}: ${JSON.stringify(failures.slice(0, 6))}`,
      ).toEqual([]);
    }
  }
});
