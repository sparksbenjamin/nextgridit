import { expect, test } from "@playwright/test";

// Aegis overhaul row A (2026-12-29): v1.0.0 was released 2026-12-28
// (v1.0.1-rc1 is the current pre-release), so the chip states the released
// version and its date instead of "release candidate", and the agent-keys
// copy follows docs/agent-access.md at v1.0.0 (workspace by default, a key
// can be bounded to selected applications). The walkthrough still honestly
// names the dated v0.1.0-rc1 capture build. This case pins both sides at
// both widths.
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
    // so the chip reads "V1.0.0 · RELEASED 2026-12-28" here and the source text
    // is what the page declares. Match case-insensitively rather than fight the CSS.
    expect(
      text,
      `${width}px: the status chip reads v1.0.0 · released 2026-12-28`,
    ).toMatch(/v1\.0\.0 · released 2026-12-28/i);
    expect(
      text,
      `${width}px: no stale release-candidate label`,
    ).not.toMatch(/v1\.0\.0 release candidate/i);

    // Row A finding 2: the agent-keys copy follows the v1.0.0 docs —
    // workspace by default, bounded keys available.
    expect(text, `${width}px: keys copy names the default scope`).toContain(
      "permissions cover the whole workspace by default",
    );
    expect(text, `${width}px: keys copy names bounded keys`).toContain(
      "a key can instead be bounded to selected applications",
    );

    // Nothing on the page may describe a shipped deployment.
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
