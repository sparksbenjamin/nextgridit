import { expect, test } from "@playwright/test";
import { siteConfig } from "../../src/lib/site-data";

for (const path of ["/", "/company-facts/"]) {
  test(`${path} Organization schema has no founding date`, async ({ page }) => {
    await page.goto(path);

    const organization = await page
      .locator("#organization-schema")
      .evaluate((node) => JSON.parse(node.textContent ?? "{}"));

    expect(organization.foundingDate).toBeUndefined();
    expect(organization.name).toBe(siteConfig.name);
    expect(organization.legalName).toBe(siteConfig.legalName);
    expect(organization.telephone).toBe(siteConfig.phone);
    expect(organization.email).toBe(siteConfig.email);
    expect(organization.url).toBe(siteConfig.url);
    expect(organization["@id"]).toBe(`${siteConfig.url}/#organization`);

    // Ben, 2026-12-07: the live YouTube channel consolidates the brand entity
    // alongside LinkedIn. The schema carries the clean URL, never the
    // UTM-tagged footer link.
    expect(organization.sameAs).toContain(
      "https://www.linkedin.com/company/next-grid-it",
    );
    expect(organization.sameAs).toContain("https://www.youtube.com/@NextGridIT");
    expect(
      organization.sameAs.every((url: string) => !url.includes("utm_")),
    ).toBe(true);
  });
}
