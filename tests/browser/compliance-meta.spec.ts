import { expect, test } from "@playwright/test";

const description =
  "Compliance-aware posture, local-first analysis options, and framework-informed technical services across HIPAA, PCI DSS, and NIST-aligned environments.";

test("compliance metadata matches the visible positioning", async ({
  page,
}) => {
  await page.goto("/compliance/");
  const meta = page.locator('meta[name="description"]');
  await expect(meta).toHaveAttribute("content", description);
  await expect(meta).not.toHaveAttribute("content", /private analysis model/i);
});
