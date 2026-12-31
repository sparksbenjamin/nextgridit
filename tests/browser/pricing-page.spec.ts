import { expect, test } from "@playwright/test";

// R-832: the pricing page. Prices, scope boundaries, and terms are verbatim
// from the pricing note via Content's copy — these cells pin the published
// numbers, the claims boundary (no review/rating markup), the nav rule, and
// the R-834 service-page links.

test("pricing page publishes every fixed-price package with its terms", async ({
  page,
}) => {
  const response = await page.goto("/pricing/");
  expect(response?.status(), "/pricing/").toBe(200);
  await expect(page).toHaveTitle("Pricing | NextGridIT");

  const cards = page.locator(".pricing-card");
  expect(await cards.count(), "eleven package cards").toBe(11);

  // Verbatim prices from the pricing note. Visible order (Batch B §3):
  // the Readiness Review leads (R-835), then the need groups — Compliance
  // and risk, Microsoft 365 and vendors, AI, Builds and briefings, hourly.
  const prices = ["$1,500 fixed", "$3,000 fixed", "$1,750 fixed", "$2,500 fixed", "$1,250 fixed", "$1,500 fixed", "$3,500 fixed", "$2,500 fixed", "$750 / $2,500 fixed", "$750 per session", "$125/hour"];
  for (let i = 0; i < prices.length; i += 1) {
    await expect(cards.nth(i).locator(".pricing-price")).toHaveText(prices[i]!);
  }
  await expect(cards.first().locator("h2")).toHaveText(
    "Cyber Insurance Readiness Review",
  );

  // Batch B §3: the start-here line and tag, the group labels in order,
  // and the scope-and-limits details (closed, but in the HTML).
  // Round 1 fix 1: Content's claim-audit replacement, exactly.
  await expect(page.locator(".pricing-start-here")).toHaveText(
    "Not sure where to start? If your cyber policy is coming up for renewal, start with the Readiness Review.",
  );
  await expect(cards.first().locator(".pricing-start-tag")).toHaveText(
    "Start here",
  );
  const labels = await page
    .locator(".pricing-group-label")
    .allTextContents();
  expect(labels).toEqual([
    "Compliance and risk",
    "Microsoft 365 and vendors",
    "AI",
    "Builds and briefings",
    "Everything else",
  ]);
  const details = page.locator(".pricing-scope-limits");
  // Hourly/ad-hoc has no fine print, so 10 of the 11 cards carry one.
  expect(await details.count(), "a details on every card with fine print").toBe(10);
  // The scope sentence and every not-in-scope limit stay in the page's
  // HTML even while the details are closed.
  const htmlEarly = await page.content();
  expect(htmlEarly).toContain("one carrier application or renewal questionnaire, one policy, one organization of up to 25 employees");
  expect(htmlEarly).toContain("Any promise of coverage, approval, or a premium outcome");
  expect(htmlEarly).toContain("Bugs found during acceptance testing are never a change — they are the work");

  // Terms block: assessment credit, payment, travel, partner rate, scoping
  // call, and the out-of-scope rule.
  const terms = page.locator(".pricing-terms");
  await expect(terms).toContainText(
    "When you book a remediation or transition project within 60 days of your assessment, NextGridIT credits the lesser of the assessment fee you paid and half the project fee toward that project. The credit applies to one project, is not transferable, and cannot be combined with the MSP partner rate or any other discount.",
  );
  await expect(terms).toContainText("net 15");
  await expect(terms).toContainText("20% below list");
  await expect(terms).toContainText(
    "Not a certification, no guarantee of an audit outcome, no managed monitoring unless separately contracted.",
  );

  // Claims boundary: no review or rating markup anywhere on the page.
  const html = await page.content();
  expect(html.match(/AggregateRating|reviewRating|"review"/gi) ?? []).toEqual([]);

  // Every card CTA preselects its package through the brief door
  // (query before the hash so the #brief fragment stays resolvable).
  const ctas = cards.locator('a[href*="#brief"]');
  expect(await ctas.count()).toBe(11);
  const firstCta = await ctas.first().getAttribute("href");
  expect(firstCta).toBe(
    "/contact/?package=Cyber%20Insurance%20Readiness%20Review#brief",
  );
  const target = await page.request.get(firstCta!.split("#")[0]!);
  expect(target.status(), "the brief door answers 200").toBe(200);
});

test("pricing offers ship one Offer per fixed-price card and none for the hourly rate", async ({
  page,
}) => {
  await page.goto("/pricing/");
  const schema = JSON.parse(
    await page.locator("#pricing-offer-schema").innerText(),
  );
  expect(schema.itemListElement).toHaveLength(10);
  const names = schema.itemListElement.map(
    (item: { item: { name: string } }) => item.item.name,
  );
  expect(names).not.toContain("Hourly / ad hoc");
  for (const item of schema.itemListElement) {
    expect(item.item.priceCurrency).toBe("USD");
    expect(item.item["@type"]).toBe("Offer");
  }
  // The card prices and the Offer prices agree exactly.
  const offers = Object.fromEntries(
    schema.itemListElement.map(
      (item: { item: { name: string; price: number } }) => [
        item.item.name,
        item.item.price,
      ],
    ),
  );
  expect(offers["Cyber Insurance Readiness Review"]).toBe(1500);
  expect(offers["HIPAA Security Risk Assessment"]).toBe(3000);
  expect(offers["Staff Security Briefing"]).toBe(750);
  expect(offers["MCP Server Security Review"]).toBe(2500);
  expect(offers["Coding & Automation"]).toBe(750);
});

test("pricing is reachable from the header More panel, the drawer and the footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const more = page.locator("header details");
  await more.first().click();
  await expect(
    page.locator('header a[href="/pricing/"]').first(),
  ).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(
    page.locator('#mobile-navigation a[href="/pricing/"]').first(),
  ).toBeVisible();

  await expect(
    page.locator('footer a[href="/pricing/"]').first(),
  ).toBeVisible();
});

test("the entry-package services link their pricing card", async ({
  page,
}) => {
  const cases = [
    ["/services/hipaa-security-assessment/", "/pricing/#hipaa-security-risk-assessment"],
    ["/services/microsoft-365/", "/pricing/#microsoft-365-security-review"],
    ["/services/msp-transition/", "/pricing/#msp-vendor-independence-review"],
    ["/services/vulnerability-assessment/", "/pricing/#external-vulnerability-assessment"],
    ["/services/ai-security/", "/pricing/#ai-security-agent-guardrails-assessment"],
    ["/services/coding-automation/", "/pricing/#coding-automation"],
  ] as const;
  for (const [path, href] of cases) {
    await page.goto(path);
    const link = page.locator(`#investment a[href="${href}"]`);
    await expect(link, `${path} links its pricing card`).toHaveCount(1);
  }
});
