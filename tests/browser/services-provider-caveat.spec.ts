import { expect, test } from "@playwright/test";

// R-401: the live /services/ hub named Claude, OpenAI and Grok in its AI cards
// but carried no provider non-implication caveat, while / and /project-fit/ do.
// Own spec file: site.spec.ts is in flight on the R-393/R-395 hero work.
test("the services hub carries the provider non-implication caveat", async ({
  page,
}) => {
  await page.goto("/services/?cb=r401-providers");
  await page.evaluate(() => document.fonts.ready);

  const mainText = await page.evaluate(
    () => (document.querySelector("main") as HTMLElement | null)?.innerText ?? "",
  );

  const hasCaveat = mainText.includes(
    "does not imply a partnership or endorsement",
  );
  expect(hasCaveat, "the non-implication caveat is in main copy").toBe(true);

  // The provider naming it qualifies stays on the page.
  expect(mainText, "Claude, OpenAI and Grok are still named").toMatch(
    /Claude, OpenAI, Grok|Claude, OpenAI, and Grok/,
  );

  // Hosted / local / hybrid positioning stays verbatim.
  expect(mainText).toMatch(/hosted/i);
  expect(mainText).toMatch(/local/i);
  expect(mainText).toMatch(/hybrid/i);
});
