import { expect, test } from "@playwright/test";

// R-384: /project-fit/ names Claude, OpenAI and Grok through the AI
// implementation funnel cards, so the page now carries the same no-partnership
// sentence /faq/ uses, with hosted / local / hybrid framing untouched.

test("project-fit names the no-partnership caveat", async ({ page }) => {
  await page.goto("/project-fit/?cb=r384-spec");
  await page.evaluate(() => document.fonts.ready);
  const text = await page.locator("main").innerText();
  expect(text).toContain(
    "naming them does not imply a partnership or endorsement",
  );
  // Hosted / local / hybrid framing stays intact.
  expect(text).toMatch(/hosted/i);
  expect(text).toMatch(/local/i);
  expect(text).toMatch(/hybrid/i);
});
