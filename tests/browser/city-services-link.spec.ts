import { expect, test } from "@playwright/test";
import { getService, locations } from "../../src/lib/site-data";

// R-320: the city template rendered in-body related-service cards but never
// linked the services hub, so every /service-areas/<city>/ page had zero
// `main a[href="/services/"]` (header and footer links do not count). The
// template now closes that section with one "See all services" link, so all
// five city pages carry it. This lives in its own spec file, disjoint from the
// R-319 local-first spec and from site.spec.ts.
test("every city page links the services hub from its body", async ({
  page,
  request,
}) => {
  expect(locations.length, "five city pages").toBe(5);

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);

    for (const location of locations) {
      const path = `/service-areas/${location.slug}/`;
      const label = `${path} at ${viewport.width}px`;
      await page.goto(`${path}?cb=r320-services-hub`);
      await page.evaluate(() => document.fonts.ready);

      const hub = page.locator('main a[href="/services/"]');
      expect(await hub.count(), `${label} hub link count`).toBeGreaterThanOrEqual(
        1,
      );
      await expect(hub.first(), `${label} hub link visible`).toBeVisible();
      await expect(hub.first(), `${label} hub link label`).toHaveText(
        "See all services",
      );

      // The related-service cards must be exactly the ones the data gives.
      const expectedDetailLinks = location.relatedServices.filter((slug) =>
        getService(slug),
      ).length;
      const detailLinks = await page.evaluate(() => {
        const links = [
          ...document.querySelectorAll<HTMLAnchorElement>(
            'main a[href^="/services/"]',
          ),
        ];
        return links.filter(
          (link) => (link.getAttribute("href") ?? "") !== "/services/",
        ).length;
      });
      expect(
        detailLinks,
        `${label} related-service card links unchanged`,
      ).toBe(expectedDetailLinks);
    }
  }

  const hubResponse = await request.get("/services/", { maxRedirects: 0 });
  expect(hubResponse.status(), "/services/ serves 200 in one hop").toBe(200);
});
