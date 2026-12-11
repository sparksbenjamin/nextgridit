import { expect, test } from "@playwright/test";
import { industries, services } from "../../src/lib/site-data";

test("company facts links its service and industry catalogue", async ({
  page,
}) => {
  // R-335: the inventory rows were plain text, so the page could not hand a
  // reader to /services/<slug>/ or /industries/<slug>/. Both rows now render
  // one anchor per site-data record, derived from the same arrays.
  await page.goto("/company-facts/?cb=r335-links");

  const read = (prefix: string) =>
    page.evaluate((selector) => {
      const links = [...document.querySelectorAll<HTMLAnchorElement>(selector)];
      return links.map((link) => ({
        href: link.getAttribute("href") ?? "",
        label: link.textContent?.trim() ?? "",
      }));
    }, `main a[href^="${prefix}"]`);

  const serviceLinks = await read("/services/");
  const industryLinks = await read("/industries/");

  expect(
    [...new Set(serviceLinks.map((link) => link.href))],
    "18 unique service hrefs",
  ).toHaveLength(18);
  expect(
    [...new Set(industryLinks.map((link) => link.href))],
    "6 unique industry hrefs",
  ).toHaveLength(6);

  expect(
    [...serviceLinks.map((link) => link.label)].sort(),
    "service labels match site-data",
  ).toEqual(services.map((service) => service.shortLabel).sort());
  expect(
    [...industryLinks.map((link) => link.label)].sort(),
    "industry labels match site-data",
  ).toEqual(industries.map((industry) => industry.title).sort());

  // The prefixes stay, so the rows still read as facts.
  const text = await page.locator("main").innerText();
  expect(text).toContain("Core service categories:");
  expect(text).toContain("Primary industries:");

  // 24 new inline boxes are the one overflow risk: 390 px at root 200 % text.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/company-facts/?cb=r335-reflow");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await page.waitForTimeout(300);
  const box = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  expect(box, "390/200% containment").toEqual({
    scrollWidth: 390,
    clientWidth: 390,
    innerWidth: 390,
  });

  // Keyboard: every one of the 24 catalogue anchors is reachable in DOM order
  // (18 services then 6 industries) with a >=3 px ring, and focus never falls
  // out to the document while the walk is in progress.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await page.goto("/company-facts/?cb=r335-focus");
  const expectedOrder = [
    ...services.map((service) => `/services/${service.slug}/`),
    ...industries.map((industry) => `/industries/${industry.slug}/`),
  ];
  const reached: string[] = [];
  let focusLosses = 0;
  for (let step = 0; step < 300 && reached.length < expectedOrder.length; step += 1) {
    await page.keyboard.press("Tab");
    const current = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      const style = element ? getComputedStyle(element) : null;
      return {
        tag: element?.tagName.toLowerCase() ?? "",
        href: element?.getAttribute?.("href") ?? "",
        outlineWidth: style ? Number.parseFloat(style.outlineWidth) || 0 : 0,
      };
    });
    if (current.tag === "body" || current.tag === "html") {
      focusLosses += 1;
      continue;
    }
    if (
      current.href.startsWith("/services/") ||
      current.href.startsWith("/industries/")
    ) {
      expect(
        current.href,
        `catalogue anchor ${reached.length + 1} in DOM order`,
      ).toBe(expectedOrder[reached.length]);
      expect(current.outlineWidth, `${current.href} focus ring`).toBeGreaterThanOrEqual(3);
      reached.push(current.href);
    }
  }
  expect(reached, "all 24 catalogue anchors reached in order").toEqual(
    expectedOrder,
  );
  expect(focusLosses, "no focus loss during the catalogue walk").toBe(0);
});
