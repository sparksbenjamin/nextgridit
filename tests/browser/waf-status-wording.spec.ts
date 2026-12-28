import { expect, test } from "@playwright/test";

// Aegis WAF page refresh (2026-12-27): the WAF repo is now at a v1.0.0
// release candidate (latest pre-release tag v1.0.0-rc7) and relicensed to
// AGPL-3.0, so the chip uses the stable "v1.0.0 release candidate" label
// that survives rc bumps, and the walkthrough honestly names the dated
// v0.1.0-rc1 capture build. This case pins both sides at both widths.
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

for (const { width, height } of WIDTHS) {
  test(`/products/aegis-waf/ describes a release candidate, not a shipped release, at ${width}px`, async ({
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
    // so the chip reads "V1.0.0 RELEASE CANDIDATE" here and the source text
    // is what the page declares. Match case-insensitively rather than fight the CSS.
    expect(
      text,
      `${width}px: the status chip still reads v1.0.0 release candidate`,
    ).toMatch(/v1\.0\.0 release candidate/i);

    // Nothing on the page may describe a shipped release or a shipped deployment.
    expect(
      /\bshipped (release|deployment)\b/i.test(text),
      `${width}px: no shipped-release / shipped-deployment wording`,
    ).toBe(false);

    // The walkthrough honestly names the dated capture build.
    expect(
      text,
      `${width}px: the walkthrough names the capture build`,
    ).toContain("v0.1.0-rc1");
    expect(
      text,
      `${width}px: the walkthrough keeps its recorded outcomes`,
    ).toContain("one forwarded request");
    expect(text, `${width}px: the 28-second run is still stated`).toContain(
      "28 seconds",
    );
    expect(text, `${width}px: narration and captions still stated`).toContain(
      "narration and English captions",
    );
  });
}
