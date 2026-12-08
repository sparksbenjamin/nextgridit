import { expect, test } from "@playwright/test";

test("HIPAA guide says an assessment is not a certification", async ({
  page,
}) => {
  await page.goto("/guides/hipaa-security-assessment-checklist/");

  const article = page.locator("article").first();
  await expect(article).toContainText("not a certification");
  await expect(article).toContainText("certification is a separate process");

  const text = await article.innerText();
  expect(text).not.toMatch(
    /NextGridIT(?:['’]s)?[^.\n]{0,80}(?:is|are) (?:HIPAA[- ])?certified/i,
  );
  expect(text).not.toMatch(/NextGridIT (?:HIPAA )?certification/i);
});
