import { expect, test } from "@playwright/test";

// Aegis line overhaul, row E (2026-12-29): the page is written from the
// README at main f7401587. The chip states the release and licence —
// "v1.0.0 · free, open source (AGPL-3.0)" — and the first screen says the
// tool enforces the limits, not the prompt, with AI optional. The rc1
// walkthrough video and storyboard are retired; the README's own graphics
// (banner, request-path, states, results, speed) replace them, so the
// honesty pins move to the published results, including the missed goal.
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

for (const { width, height } of WIDTHS) {
  test(`/products/aegis-waf/ describes the released v1.0.0, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/products/aegis-waf/");
    expect(response?.status(), "/products/aegis-waf/").toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const text = await page.evaluate(
      () => document.querySelector("main")?.innerText ?? "",
    );

    // The chip is the product's status claim and must stay exactly as approved.
    // innerText follows rendered casing: .aegis-kicker is text-transform: uppercase,
    // so the chip reads "V1.0.0 · FREE, OPEN SOURCE (AGPL-3.0)" here and the
    // source text is what the page declares. Match case-insensitively.
    expect(
      text,
      `${width}px: the status chip reads v1.0.0 · free, open source (AGPL-3.0)`,
    ).toMatch(/v1\.0\.0 · free, open source \(AGPL-3\.0\)/i);
    expect(
      text,
      `${width}px: no stale release-candidate or dated-chip label`,
    ).not.toMatch(/v1\.0\.0 (release candidate|· released)/i);

    // First screen: the tool enforces the limits, and AI is optional.
    expect(text, `${width}px: enforcement stated in plain words`).toContain(
      "the limits are enforced by the tool, not asked for in the prompt",
    );
    expect(text, `${width}px: AI optional, none built in`).toContain(
      "AI is optional: Aegis works fully without it, and has none built in",
    );

    // Published results, including the missed goal, exactly as the README
    // states them (tested December 28, 2026, GoTestWAF).
    expect(text, `${width}px: attacks stopped figure`).toContain(
      "674 of 675 (99.9%)",
    );
    expect(text, `${width}px: false-positive figure`).toContain(
      "7 of 141 (5.0%)",
    );
    expect(text, `${width}px: the missed goal stays prominent`).toContain(
      "41 of 1,247 (3.3%). Goal: 3% or less — not met yet",
    );

    // Nothing on the page may describe a shipped deployment.
    expect(
      /\bshipped (release|deployment)\b/i.test(text),
      `${width}px: no shipped-release / shipped-deployment wording`,
    ).toBe(false);
  });
}

test("the README graphics render with real images and honest captions", async ({
  page,
}) => {
  await page.goto("/products/aegis-waf/?cb=r849-graphics");
  // The retired rc1 video and storyboard are gone.
  expect(await page.locator("video").count()).toBe(0);
  expect(
    await page.locator("details.aegis-walkthrough-storyboard").count(),
  ).toBe(0);
  // The README's own graphics render: banner in the hero, request-path,
  // states, results and speed figures further down, all with real images.
  for (const source of [
    "/aegis/readme-banner-light.png",
    "/aegis/request-path-light.png",
    "/aegis/states-light.png",
    "/aegis/results-light.png",
    "/aegis/speed-light.png",
  ]) {
    const image = page.locator(`img[src="${source}"]`);
    await expect(image, `${source} renders`).toHaveCount(1);
    // The lower figures are loading="lazy": bring them into view so the
    // browser actually fetches them, then require a real bitmap.
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  // Each graphic carries a caption naming it as the README's own.
  const body = await page.locator("main").innerText();
  expect(body).toContain("The project’s own README graphic.");
  expect(body).toContain("The README’s request-path graphic.");
  expect(body).toContain("The README’s results graphic");
});
