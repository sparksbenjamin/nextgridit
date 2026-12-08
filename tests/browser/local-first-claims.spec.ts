import { expect, test } from "@playwright/test";

const nonPartnership =
  "Claude, OpenAI, and Grok are named as providers we can work with; naming them does not imply a partnership or endorsement.";

test("local-first names providers with the non-partnership sentence", async ({
  page,
}) => {
  await page.goto("/local-first/");

  const text = await page.locator("main").innerText();
  expect(text.split(nonPartnership).length - 1).toBe(1);
  await expect(page.locator("main")).toContainText("Claude");
  await expect(page.locator("main")).toContainText("OpenAI");
  await expect(page.locator("main")).toContainText("Grok");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/local-first/");
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
