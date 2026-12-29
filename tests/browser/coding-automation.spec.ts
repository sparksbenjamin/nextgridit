// Coding and automation service page (fleet-ops/handoffs/coding-offer-brief-2026-12-29.md).
// Data-level checks run against the production entry; the browser checks
// pin the brief's exact copy: the two fixed sizes, the deposit and
// change-rule blocks verbatim, the AI-agents-under-review fact, the
// single contact path /contact/#brief (R-841), and the proof limits —
// no client names, no outcome numbers, no invented claims.
import { expect, test } from "@playwright/test";
import { getService } from "../../src/lib/site-data";

test("the coding-automation service record carries the brief's facts", () => {
  const service = getService("coding-automation");
  expect(service).toBeDefined();
  expect(service?.title).toBe("Coding and automation projects.");
  expect(service?.metaTitle).toBe("Coding and Automation Projects");
  expect(service?.summary).toBe(
    "Fixed-price coding and automation: $750 for one automation or integration, $2,500 for a small tool or agent pipeline. AI agents write the code; Ben reviews it.",
  );
  expect(service?.kicker).toBe("Services");
  expect(service?.pricingEntry?.href).toBe("/pricing/#coding-automation");
  expect(service?.primaryCta).toEqual({
    label: "Tell us about the task",
    href: "/contact/#brief",
  });
  // The two prices and nothing else: no freelance floors, no first-jobs
  // exception ([VERIFY 1] default), no platform names ([VERIFY 3] default).
  const prices = JSON.stringify(service);
  expect(prices).toContain("$750");
  expect(prices).toContain("$2,500");
  expect(prices).not.toContain("850");
  expect(prices).not.toContain("950");
  expect(prices).not.toContain("first job");
  expect(prices).not.toContain("Upwork");
  expect(prices).not.toContain("Fiverr");
  expect(prices).not.toContain("guarantee");
});

test("the page renders the brief's copy with both verbatim blocks", async ({
  page,
}) => {
  await page.goto("/services/coding-automation/?cb=r849-coding");
  await expect(page).toHaveTitle("Coding and Automation Projects | NextGridIT");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Coding and automation projects.",
  );
  await expect(page.locator("main")).toContainText(
    "AI agents write the code. Ben Sparks reviews, tests, and signs off every line before you see it. Two fixed prices, agreed scope, no open-ended clock.",
  );
  // The two sizes with their prices.
  await expect(page.locator("#the-two-sizes")).toContainText(
    "Automation Starter — $750 fixed",
  );
  await expect(page.locator("#the-two-sizes")).toContainText(
    "Custom Build — $2,500 fixed",
  );
  // Deposit block, pricing-note wording verbatim.
  await expect(page.locator("main")).toContainText(
    "50% to schedule, 50% at delivery, net 15. On freelance platforms the same shape applies: the first milestone is funded before the build starts.",
  );
  // Change-rule block, pricing-note wording verbatim.
  await expect(page.locator("main")).toContainText(
    "Scope is the agreed acceptance tests. Anything not in the tests is a change, quoted at $125/hour in 30-minute increments and agreed in writing before it starts. Bugs found during acceptance testing are never a change — they are the work. New ideas after the build starts go to a phase-two quote.",
  );
  // Checkable proof: public repos and this site, no client names.
  await expect(page.locator("#check-before-you-hire")).toContainText(
    "github.com/nextgridit-team",
  );
  await expect(page.locator("#check-before-you-hire")).toContainText(
    "We do not post client names or outcome numbers on this page.",
  );
  // FAQ parity: all five questions render.
  for (const question of [
    "Who actually writes the code?",
    "What does it cost?",
    "What happens if I need changes mid-build?",
    "What do you hand over?",
    "How do we start?",
  ]) {
    await expect(page.locator("main details summary", { hasText: question })).toBeVisible();
  }
  // R-841: the only contact door is the brief form; no booking URLs.
  const html = await page.content();
  expect(html).not.toMatch(/bookings|calendly|schedule-a-call/i);
  const briefDoors = page.locator('main a[href="/contact/#brief"]');
  expect(await briefDoors.count()).toBeGreaterThanOrEqual(1);
});

test("the pricing card, hub card and llms twin exist", async ({
  page,
  request,
}) => {
  await page.goto("/pricing/?cb=r849-coding");
  const card = page.locator("#coding-automation");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("$750 / $2,500 fixed");
  const schema = JSON.parse(
    await page.locator("#pricing-offer-schema").innerText(),
  );
  const offer = schema.itemListElement.find(
    (item: { item: { name: string } }) => item.item.name === "Coding & Automation",
  );
  expect(offer?.item.price).toBe(750);

  await page.goto("/services/?cb=r849-coding");
  // Hub cards deep-link the #scope anchor by default (skill convention).
  await expect(
    page.locator('main a[href^="/services/coding-automation/"]'),
  ).toHaveCount(1);

  const twin = await (
    await request.get("/llms/services/coding-automation.md?cb=r849-coding")
  ).text();
  expect(twin).toContain("Coding and automation projects.");
  expect(twin).toContain("$750");
  expect(twin).toContain("$2,500");
  expect(twin).toContain("AI agents write the code");

  const sitemap = await (await request.get("/sitemap.xml?cb=r849-coding")).text();
  expect(sitemap).toContain(
    "<loc>https://www.nextgridit.com/services/coding-automation/</loc>",
  );
});
