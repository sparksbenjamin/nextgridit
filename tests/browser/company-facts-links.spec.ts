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

  // Keyboard: the new anchors are reachable in DOM order with a >=3 px ring.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await page.goto("/company-facts/?cb=r335-focus");
  const rings: number[] = [];
  for (let step = 0; step < 80; step += 1) {
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element) return null;
      const href = element.getAttribute?.("href") ?? "";
      if (!href.startsWith("/services/") && !href.startsWith("/industries/"))
        return null;
      const style = getComputedStyle(element);
      return {
        width: Number.parseFloat(style.outlineWidth) || 0,
        style: style.outlineStyle,
      };
    });
    if (ring) rings.push(ring.width);
    if (rings.length === 4) break;
  }
  expect(rings.length, "catalogue links reached by keyboard").toBeGreaterThan(0);
  for (const width of rings) expect(width, "focus ring width").toBeGreaterThanOrEqual(3);
});
