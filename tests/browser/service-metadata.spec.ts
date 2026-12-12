import { expect, test } from "@playwright/test";

// R-343: /services/cybersecurity-services/ shipped <title> "AI & Security
// Assessments in Upstate SC | NextGridIT" while its H1 and shortLabel are
// "Cybersecurity services", so the title never named its own service. The title
// must carry both the page's own label and the header destination wording.
// This is its own spec file: site.spec.ts and soft-navigation.spec.ts are being
// edited on other candidates.
test("the cybersecurity services title names the service and the assessments", async ({
  page,
}) => {
  await page.goto("/services/cybersecurity-services/?cb=r343-title");

  const state = await page.evaluate(() => {
    const og = document.querySelector('meta[property="og:title"]');
    return {
      title: document.title,
      ogTitle: og?.getAttribute("content") ?? null,
      h1: document.querySelector("h1")?.textContent?.trim() ?? "",
    };
  });

  expect(state.title).toContain("Cybersecurity Services");
  expect(state.title).toContain("Security Assessments");
  expect(state.title.endsWith("| NextGridIT"), state.title).toBe(true);
  expect(state.ogTitle, "og:title mirrors the document title").toBe(
    state.title,
  );

  // The H1 stays the page's own label — only the metadata title changed.
  expect(state.h1.toLowerCase()).toContain("cybersecurity");
});
