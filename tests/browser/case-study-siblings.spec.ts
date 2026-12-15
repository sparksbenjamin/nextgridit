import { expect, test } from "@playwright/test";

// R-656: all four /case-studies/* details rendered zero in-body /case-studies/
// links other than the breadcrumb and the page itself, so the site's only
// customer-evidence pages had no lateral route between them. The renderer was
// already correct — it prints `relatedLinks` in a nav labelled "Related services
// and areas" — and those four `caseStudies` entries had no /case-studies/ path in
// the array. The fix is data only; this covers all four slugs, not a sample.
const SLUGS = [
  "msp-transition",
  "vendor-lockout-recovery",
  "m365-admin-reset",
  "aegis-dns-policy-enforcement",
] as const;

test("every case-study detail links its siblings in the body", async ({
  page,
}) => {
  test.setTimeout(180_000);

  for (const slug of SLUGS) {
    const path = `/case-studies/${slug}/`;
    const response = await page.goto(path);
    expect(response?.status(), `${path} answers 200`).toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const siblings = await page.evaluate((own) => {
      const main = document.querySelector("main");
      if (!main) return [];
      return [...main.querySelectorAll('a[href^="/case-studies/"]')]
        .filter((anchor) => {
          const href = (anchor.getAttribute("href") ?? "").split("#")[0];
          const normalised = href.replace(/\/$/, "");
          if (normalised === "/case-studies" || normalised === own) return false;
          const rect = anchor.getBoundingClientRect();
          const style = getComputedStyle(anchor);
          return (
            rect.width > 1 &&
            rect.height > 1 &&
            style.visibility !== "hidden" &&
            style.display !== "none"
          );
        })
        .map((anchor) => ({
          href: anchor.getAttribute("href") ?? "",
          label: (anchor.textContent ?? "").replace(/\s+/g, " ").trim(),
        }));
    }, `/case-studies/${slug}`);

    expect(
      siblings.length,
      `${path} renders at least one sibling case-study control`,
    ).toBeGreaterThan(0);

    const first = siblings[0];
    expect(first.label.length, `${path} first sibling has a label`).toBeGreaterThan(
      2,
    );
    expect(
      /^\/case-studies\/[a-z0-9-]+\/$/.test(first.href),
      `${path} first sibling points at an in-family study (${first.href})`,
    ).toBe(true);

    // Tab-reachable with a real focus ring: walk the tab order until the anchor
    // holds focus, then read the computed outline.
    let reachable = null as null | { outlineWidth: number; outlineStyle: string };
    for (let stop = 0; stop < 90; stop += 1) {
      await page.keyboard.press("Tab");
      reachable = await page.evaluate((href) => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || active.getAttribute("href") !== href) return null;
        const style = getComputedStyle(active);
        return {
          outlineWidth: Number.parseFloat(style.outlineWidth) || 0,
          outlineStyle: style.outlineStyle,
        };
      }, first.href);
      if (reachable) break;
    }
    expect(
      reachable,
      `${path} first sibling "${first.label}" is Tab-reachable`,
    ).not.toBeNull();
    expect(
      reachable!.outlineWidth,
      `${path} first sibling draws a ring of at least 3 px`,
    ).toBeGreaterThanOrEqual(3);

    // One hop, one 200, and it is that study's own page.
    await page.locator(`main a[href="${first.href}"]`).first().click();
    await page.waitForURL(
      (url) =>
        url.pathname.replace(/\/$/, "") ===
        first.href.replace(/\/$/, ""),
      { timeout: 15_000 },
    );
    expect(new URL(page.url()).pathname, `${path} landed page`).toBe(first.href);
    const direct = await page.request.get(first.href);
    expect(direct.status(), `${path} first sibling lands 200 in one hop`).toBe(
      200,
    );
    expect(await page.locator("main h1").count(), `landed page has one h1`).toBe(
      1,
    );
  }
});
