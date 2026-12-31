import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Products page visual fixes (fleet-ops/handoffs/products-visual-fixes-2026-12-30.md
// + releases/4cf4548…/visual.md): computed contrast of every visible text
// element in both themes at both widths, one disclosure marker per question,
// and the Pause control / development tag clear of the drawings.

const CASES: Array<{ width: number; height: number; theme: "light" | "dark" }> = [
  { width: 1440, height: 900, theme: "light" },
  { width: 1440, height: 900, theme: "dark" },
  { width: 390, height: 844, theme: "light" },
  { width: 390, height: 844, theme: "dark" },
];

for (const { width, height, theme } of CASES) {
  test(`/products/ text contrast at ${width}px, ${theme} theme`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/products/?cb=visual-contrast");
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") {
      await page
        .locator("footer")
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
    }
    const failures = await auditContrast(page, ".prodred");
    expect(
      failures,
      `contrast failures at ${width}px ${theme}: ${JSON.stringify(failures.slice(0, 8))}`,
    ).toEqual([]);
  });
}

test("breadcrumb sits inside the page column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=visual-breadcrumb");
  await page.evaluate(() => document.fonts.ready);
  const state = await page.evaluate(() => {
    const nav = document.querySelector("nav.breadcrumbs");
    const shell = nav?.parentElement;
    if (!nav || !shell) return null;
    const n = nav.getBoundingClientRect();
    const s = shell.getBoundingClientRect();
    return { navLeft: n.left, shellLeft: s.left, shellWidth: s.width };
  });
  expect(state, "breadcrumb wrapper present").not.toBeNull();
  expect(state!.shellWidth, "the wrapper is the page column").toBeLessThan(1281);
  expect(
    state!.navLeft - state!.shellLeft,
    "the trail is inset from the column edge",
  ).toBeGreaterThanOrEqual(20);
});

test("one disclosure marker per product question", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=visual-faq");
  await page.evaluate(() => document.fonts.ready);
  const summaries = page.locator(".faq-list summary");
  await expect(summaries).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const text = (await summaries.nth(i).innerText()).trim();
    expect(text, `question ${i} carries no literal plus`).not.toMatch(/\+/);
  }
  const markers = await page.evaluate(() =>
    [...document.querySelectorAll(".faq-list summary")].map((s) =>
      getComputedStyle(s, "::after").content,
    ),
  );
  expect(
    markers.every((m) => m.includes("+")),
    "every question renders exactly one CSS marker",
  ).toBe(true);
});

test("the WAF Pause control is clear of the drawing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=visual-pause");
  await page.evaluate(() => document.fonts.ready);
  const state = await page.evaluate(() => {
    const canvas = document.querySelector('canvas[aria-label^="Requests meet the Core Rule Set"]');
    const buttons = [...document.querySelectorAll("button")].filter((b) =>
      /pause animation/i.test(b.getAttribute("aria-label") ?? ""),
    );
    if (!canvas) return null;
    const c = canvas.getBoundingClientRect();
    const overlaps = buttons.map((b) => {
      const r = b.getBoundingClientRect();
      return !(
        r.right < c.left ||
        r.left > c.right ||
        r.bottom < c.top ||
        r.top > c.bottom
      );
    });
    return { total: buttons.length, overlapping: overlaps.filter(Boolean).length };
  });
  expect(state, "the WAF drawing is present").not.toBeNull();
  expect(state!.overlapping, "no pause button intersects the drawing").toBe(0);
});

test("the In development tag is clear of the lane traffic line", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(`/products/?cb=visual-tag-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const state = await page.evaluate(() => {
      const tag = document.querySelector(".lane-picker-tag");
      const group = document.querySelector('[role="group"]');
      if (!tag || !group) return null;
      const t = tag.getBoundingClientRect();
      const g = group.getBoundingClientRect();
      // Lane 3's traffic line sits at y = 424 in group coordinates
      // (mapY(3) = 3*118+70); sprites are ~12px tall. The tag renders
      // below the picker, so its centre must clear the line's band.
      const tagCenter = t.top - g.top + t.height / 2;
      return { tagCenter, lineY: 424 };
    });
    expect(state, "the tag and its lane group are present").not.toBeNull();
    expect(
      Math.abs(state!.tagCenter - state!.lineY),
      `tag clears the lane line at ${width}px`,
    ).toBeGreaterThan(14);
  }
});
