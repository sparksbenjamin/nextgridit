import { expect, test } from "@playwright/test";

// R-412: /technologies/local-ai-processing/ named Claude, OpenAI and Grok in the
// related-service summary with no non-partnership note anywhere on the page. The
// technology template rendered only the service summary, never the description
// that carries the caveat. Own spec file: disjoint from site.spec.ts.
test("technology pages that name AI providers carry the non-partnership caveat", async ({
  page,
}) => {
  await page.goto("/technologies/local-ai-processing/?cb=r412-caveat");
  await page.evaluate(() => document.fonts.ready);

  const mainText = await page.evaluate(
    () =>
      (document.querySelector("main") as HTMLElement | null)?.innerText ?? "",
  );

  expect(mainText).toMatch(/do(?:es)? not imply (?:a )?(?:partnership|endorsement)/i);
  expect(mainText).toMatch(/Claude/);
  expect(mainText).toMatch(/OpenAI/);
  expect(mainText).toMatch(/Grok/);
  expect(mainText).toMatch(/Hosted, local, and hybrid AI workflows/);
});
