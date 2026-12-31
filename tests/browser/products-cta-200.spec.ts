import { expect, test } from "@playwright/test";

// R-709: /products/ at 1024x768 with root text at 200% overflowed the viewport by
// 12 px — clientWidth 1024, scrollWidth 1036, .project-cta-actions right edge
// 1035.7 — because the CTA row's actions column is flex-shrink:0 and its "Book a
// consultation" button set the row's minimum width. The row wraps now and the
// button can wrap its own label, so the tablet band holds at 200% text.
test("/products/ holds at 1024x768 with root text at 200%", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const response = await page.goto("/products/");
  expect(response?.status(), "/products/").toBe(200);
  await page.evaluate(() => document.fonts.ready);

  const before = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(before.clientWidth, "layout viewport").toBe(1024);

  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.waitForTimeout(400);

  const state = await page.evaluate(() => {
    // Products redesign (2026-12-30): the page's closing section is its own
    // "Or have us set it up" block, not the shared section.project-cta.
    const actions = document.querySelector(".setup-actions");
    const button = actions?.querySelector("a") ?? null;
    const rect = actions?.getBoundingClientRect() ?? null;
    const buttonRect = button?.getBoundingClientRect() ?? null;
    return {
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      actionsRight: rect ? Math.round(rect.right * 10) / 10 : null,
      buttonRight: buttonRect ? Math.round(buttonRect.right * 10) / 10 : null,
      actionsText: (actions?.textContent ?? "").replace(/\s+/g, " ").trim(),
    };
  });

  expect(state.actionsRight, ".project-cta-actions rendered").not.toBeNull();
  expect(
    state.scrollWidth,
    `document does not overflow (scrollWidth ${state.scrollWidth} <= 1024)`,
  ).toBeLessThanOrEqual(1024);
  expect(
    state.actionsRight!,
    `CTA row stays inside the viewport (right ${state.actionsRight})`,
  ).toBeLessThanOrEqual(1024);
  expect(
    state.buttonRight!,
    `the brief button stays inside the viewport (right ${state.buttonRight})`,
  ).toBeLessThanOrEqual(1024);
  // R-841: the single primary CTA is the brief button.
  expect(state.actionsText).toContain("Send a project brief");
});

test("/products/ holds at 1024x768 with root text at 100% (no regression)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const response = await page.goto("/products/");
  expect(response?.status(), "/products/").toBe(200);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const state = await page.evaluate(() => {
    const actions = document.querySelector(".setup-actions")!;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      actionsRight: Math.round(actions.getBoundingClientRect().right * 10) / 10,
    };
  });
  expect(state.scrollWidth, "no overflow at 100% text").toBeLessThanOrEqual(1024);
  expect(state.actionsRight, "CTA row inside the viewport at 100%").toBeLessThanOrEqual(
    1024,
  );
});
