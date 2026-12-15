import { expect, test } from "@playwright/test";

// R-650: eight service details rendered no in-body sibling-service control at
// all — the breadcrumb back to /services/ and the page's own links were the only
// /services/ anchors in main — so a visitor reading one service dead-ended.
// The template has always rendered the "Related services" nav when the data is
// present; those eight site-data entries simply omitted `relatedServices`. The
// fix is data only, and this case covers all eight slugs rather than a sample.
const SLUGS = [
  "network-wifi",
  "microsoft-365",
  "camera-systems",
  "hipaa-security-assessment",
  "infrastructure-hardening",
  "nist-800-171-readiness",
  "msp-transition",
  "vendor-lockout-recovery",
] as const;

test("every service detail links its siblings in the body", async ({ page }) => {
  test.setTimeout(180_000);

  // The hub's eighteen slugs, read once from the hub itself.
  const hubResponse = await page.goto("/services/");
  expect(hubResponse?.status(), "/services/").toBe(200);
  const hubSlugs = await page.evaluate(() =>
    [
      ...document.querySelectorAll('main a[href^="/services/"]'),
    ]
      .map((anchor) => anchor.getAttribute("href") ?? "")
      .map((href) => href.split("#")[0].replace(/\/$/, ""))
      .filter((href) => /^\/services\/[a-z0-9-]+$/.test(href))
      .map((href) => href.replace("/services/", "")),
  );
  const hub = new Set(hubSlugs);
  expect(hub.size, "/services/ lists eighteen distinct services").toBe(18);

  for (const slug of SLUGS) {
    const path = `/services/${slug}/`;
    const response = await page.goto(path);
    expect(response?.status(), `${path} answers 200`).toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const links = await page.evaluate(
      (own) => {
        const main = document.querySelector("main");
        if (!main) return [];
        return [...main.querySelectorAll('a[href^="/services/"]')]
          .filter((anchor) => {
            const href = (anchor.getAttribute("href") ?? "").split("#")[0];
            const normalised = href.replace(/\/$/, "");
            if (normalised === "/services" || normalised === own) return false;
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
      },
      `/services/${slug}`,
    );

    expect(
      links.length,
      `${path} renders at least one sibling-service control`,
    ).toBeGreaterThan(0);

    const first = links[0];
    const firstSlug = first.href
      .split("#")[0]
      .replace(/\/$/, "")
      .replace("/services/", "");
    expect(
      hub.has(firstSlug),
      `${path} first sibling "${first.label}" (${first.href}) is one of the hub's eighteen`,
    ).toBe(true);
    expect(firstLabelIsReal(first.label), `${path} first sibling has a label`).toBe(
      true,
    );

    // One hop, one 200, and it is that service's own page. A Next <Link> can
    // resolve client-side without a document load, so assert the URL, then take
    // the status from a direct request rather than waiting on a navigation event
    // that may never fire.
    await page.locator(`main a[href="${first.href}"]`).first().click();
    await page.waitForURL(
      (url) => url.pathname.replace(/\/$/, "") === `/services/${firstSlug}`,
      { timeout: 15_000 },
    );
    expect(new URL(page.url()).pathname.replace(/\/$/, ""), `landed page`).toBe(
      `/services/${firstSlug}`,
    );
    const direct = await page.request.get(`/services/${firstSlug}/`);
    expect(direct.status(), `${path} first sibling lands 200`).toBe(200);
    expect(
      await page.locator("main h1").count(),
      `landed page has one h1`,
    ).toBe(1);
  }
});

function firstLabelIsReal(label: string) {
  return label.length > 2 && !/^related/i.test(label);
}
