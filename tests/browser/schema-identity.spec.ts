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
  });
}
