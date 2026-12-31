import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// Aegis WAF page redesign (2026-12-30): Ben's design replaces the row-E
// page. The hero eyebrow carries the release line — "v1.0.1 · free, open
// source (AGPL-3.0) · released 2026-12-30" — the first screen says an
// agent is optional, and the published results (content/waf-results.json,
// December 30, 2026) include the missed goal. The README graphics of the
// row-E page are replaced by the live-page screenshot and the page's own
// canvas drawings.
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

for (const { width, height } of WIDTHS) {
  test(`/products/aegis-waf/ describes the released v1.0.1, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/products/aegis-waf/");
    expect(response?.status(), "/products/aegis-waf/").toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const text = await page.evaluate(
      () => document.querySelector("main")?.innerText ?? "",
    );

    // The hero eyebrow is the product's status claim and must stay exactly
    // as approved (change 2: v1.0.1, released 2026-12-30).
    expect(
      text,
      `${width}px: the status line reads v1.0.1 · free, open source (AGPL-3.0) · released 2026-12-30`,
    ).toContain("v1.0.1 · free, open source (AGPL-3.0) · released 2026-12-30");
    expect(
      text,
      `${width}px: no stale release-candidate or v1.0.0-as-current label`,
    ).not.toMatch(/v1\.0\.0 (release candidate|· released)/i);
    expect(
      text,
      `${width}px: v1.0.0 is not presented as current`,
    ).not.toContain("v1.0.0 · free, open source");

    // First screen: the agent is optional.
    expect(text, `${width}px: AI optional in the hero`).toContain(
      "Let an AI agent help run it, or don’t. It works fully without one",
    );
    // Propose keys: newest build only, not in v1.0.1 (change 3).
    expect(
      text,
      `${width}px: Propose hedge is the plain statement`,
    ).toContain("Propose keys are in the newest build only, not in v1.0.1");

    // Published results, including the missed goal, from the data file
    // (December 30, 2026, GoTestWAF + the everyday-request set).
    expect(text, `${width}px: attacks stopped figure`).toContain(
      "674 of 675. Goal: 90% or more",
    );
    expect(text, `${width}px: attacks stopped percent`).toContain("99.9%");
    expect(text, `${width}px: false-positive figure`).toContain(
      "7 of 141. Goal: 5% or less",
    );
    expect(text, `${width}px: the missed goal stays prominent`).toContain(
      "41 of 1,247. Goal: 3% or less",
    );
    expect(text, `${width}px: the miss is named`).toContain(
      "Goal not met yet",
    );

    // Nothing on the page may describe a shipped deployment.
    expect(
      /\bshipped (release|deployment)\b/i.test(text),
      `${width}px: no shipped-release / shipped-deployment wording`,
    ).toBe(false);
  });
}

test("the llms twin carries the data file's test date and version", () => {
  // R-852 fix round: the twin drifted twice after the v1.0.1 bump — the
  // Propose hedge said "newer than v1.0.0" and the results paragraph said
  // "tested December 28, 2026". The twin must mirror content/waf-results.json
  // (the single source) and the service AI page must state the current
  // release. Exploit Detections v1.0.0 lines are correct and untouched.
  const results = JSON.parse(
    readFileSync(join(process.cwd(), "content", "waf-results.json"), "utf8"),
  ) as { protection: { tested: string } };
  const twin = readFileSync(
    join(process.cwd(), "content", "llms", "aegis-waf.md"),
    "utf8",
  );
  expect(twin).toContain(`tested ${results.protection.tested} with GoTestWAF`);
  expect(twin).not.toContain("tested December 28, 2026");
  expect(twin).toContain("in the newest build only, not in v1.0.1");

  const aiSecurity = readFileSync(
    join(process.cwd(), "content", "llms", "services", "ai-security.md"),
    "utf8",
  );
  expect(aiSecurity).toContain("released at v1.0.1");
  expect(aiSecurity).not.toContain("released at v1.0.0");
});

test("the live-page screenshot renders with its honest caption", async ({
  page,
}) => {
  await page.goto("/products/aegis-waf/?cb=wafred-graphics");
  // The retired rc1 video and storyboard are gone.
  expect(await page.locator("video").count()).toBe(0);
  expect(
    await page.locator("details.aegis-walkthrough-storyboard").count(),
  ).toBe(0);
  // The real screenshot (change 4) renders with a real bitmap.
  const image = page.locator('img[src="/aegis/waf-live-page-top.png"]');
  await expect(image, "the live-page screenshot renders").toHaveCount(1);
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      image.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  // Caption stays: "The live page, with made-up traffic."
  const body = await page.locator("main").innerText();
  expect(body).toContain("The live page, with made-up traffic.");
});
