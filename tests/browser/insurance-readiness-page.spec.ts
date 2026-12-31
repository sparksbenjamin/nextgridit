import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Site alignment Batch 1 (fleet-ops/handoffs/site-alignment-copy-batch1.md
// §1): the insurance readiness page as the worked example of the shared
// style. Every price, scope and limit is the record's own wording — the
// tests pin them so a rewrite cannot drift. The drawing must Pause, stay
// still for reduced motion and carry its alt text and caption; the page
// reads fully without JavaScript; contrast holds in both themes.

const PATH = "/services/cyber-insurance-readiness/";

test("no working notes leak into public copy", async ({ request }) => {
  // Insurance visual fix 1: side notes written for reviewers ("From the
  // record —", "the record's own") must never reach the built page.
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>[^<]+<\/loc>/g)].map((m) =>
    m[0].replace(/<loc>|<\/loc>/g, "").replace("https://www.nextgridit.com", ""),
  );
  for (const path of paths) {
    const response = await request.get(path);
    if (!response.ok()) continue;
    const html = await response.text();
    expect(
      html.includes("From the record") || html.includes("the record’s own"),
      `${path}: working notes must not appear`,
    ).toBe(false);
  }
});

test("opening band says the one thing and keeps the limit visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(PATH);
  await page.evaluate(() => document.fonts.ready);
  const band = page.locator(".style-band").first();
  await expect(band.getByRole("heading", { level: 1 })).toHaveText(
    "Cyber insurance readiness in Upstate SC",
  );
  await expect(band).toContainText("Fixed-price review");
  await expect(band).toContainText(
    "Your renewal questionnaire, answered with proof.",
  );
  await expect(band).toContainText("$1,500 fixed");
  await expect(
    band.getByRole("link", { name: "Bring your renewal questionnaire" }),
  ).toHaveAttribute("href", "/contact/#brief");
  await expect(band).toContainText(
    "No promised coverage, approval, or premium outcome",
  );
  // The old hero's in-page jumps survive: #scope and #investment.
  await expect(band.locator('a[href="#scope"]')).toHaveCount(1);
  await expect(band.locator('a[href="#investment"]')).toHaveCount(1);
});

test("the 250-word paragraph is gone; the pattern is in its place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(PATH);
  const text = await page.locator("main").innerText();
  expect(text).not.toContain("Cyber insurance renewals have stopped being a formality.");
  // What you get is the record's five deliverables, not a wall.
  const items = page.locator(".style-check-list li");
  expect(await items.count()).toBe(5);
  await expect(items.nth(0)).toContainText("Questionnaire walkthrough");
  await expect(items.nth(2)).toContainText("underwriter-ready evidence pack");
  await expect(items.nth(3)).toContainText("from $2,000 for scoped projects");
});

test("the drawing pauses, names itself and captions itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(PATH);
  await page.evaluate(() => document.fonts.ready);
  // Round 2: the drawing lives in the band's right half; its alt text is
  // real HTML (.style-drawing-alt) and the question labels are HTML too.
  const drawing = page.locator(".style-band-drawing").first();
  await expect(drawing).toBeVisible();
  await expect(drawing.locator(".style-drawing-alt")).toContainText(
    "Questionnaire lines pass through an evidence check and come out either proven or on the fix list. Illustration, not a live review.",
  );
  const labels = drawing.locator(".idw-label");
  expect(await labels.count()).toBeGreaterThanOrEqual(4);
  await expect(drawing).toContainText("Illustration, not a live review.");
  const pause = drawing.getByRole("button", { name: "Pause animation" });
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(
    drawing.getByRole("button", { name: "Play animation" }),
  ).toBeVisible();
  // The labels are real HTML text at 14px or more.
  for (const label of ["questionnaire", "evidence", "proven / fix list"]) {
    const tag = drawing.locator(".style-drawing-tag", { hasText: label });
    await expect(tag).toBeVisible();
    const size = await tag.evaluate(
      (el) => parseFloat(getComputedStyle(el).fontSize) || 0,
    );
    expect(size, `${label} label is at least 14px`).toBeGreaterThanOrEqual(14);
  }
});

test("steps keep their numbers and durations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PATH);
  const steps = page.locator(".style-steps > li");
  expect(await steps.count()).toBe(4);
  // Visual fix 3: the reset strips ordered-list markers, so the shared
  // style renders the number as a styled span on every service page.
  const numbers = page.locator(".style-step-number");
  expect(await numbers.count()).toBe(4);
  for (let n = 0; n < 4; n++) {
    await expect(numbers.nth(n)).toHaveText(String(n + 1));
  }
  await expect(steps.nth(0)).toContainText("Scoping call");
  await expect(steps.nth(0)).toContainText("30 minutes");
  await expect(steps.nth(2)).toContainText("Evidence verification");
  await expect(steps.nth(2)).toContainText("1 week");
});

test("price and limits are fact rows with the record's numbers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(PATH);
  const rows = page.locator(".style-fact-row");
  expect(await rows.count()).toBe(7);
  const text = await page.locator("main").innerText();
  expect(text).toContain("Readiness Review");
  expect(text).toContain("$1,500 fixed");
  expect(text).toContain("up to 25 employees at up to 2 locations");
  expect(text).toContain("$125/hour, agreed before that work starts");
  expect(text).toContain("Annual renewal re-check");
  expect(text).toContain("$750");
  expect(text).toContain("capped at half the project fee");
  // Delivery row is the record's own sentence.
  expect(text).toContain("Remote-first");
});

test("the five questions survive, no-guarantee first", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PATH);
  const questions = page.locator(".style-questions details");
  expect(await questions.count()).toBe(5);
  await expect(questions.nth(0).locator("summary")).toContainText(
    "Does this guarantee we get coverage or a better premium?",
  );
  await questions.nth(0).locator("summary").click();
  await expect(questions.nth(0)).toContainText(
    "No — and be wary of anyone who promises that.",
  );
});

test("closing band keeps the scoping-call honesty", async ({ page }) => {
  await page.goto(PATH);
  const closing = page.locator(".style-band-closing");
  await expect(closing).toContainText(
    "The scoping call is free — and if the review is not worth the money for your renewal, that call says so.",
  );
  await expect(
    closing.getByRole("link", { name: "Bring your renewal questionnaire" }),
  ).toHaveAttribute("href", "/contact/#brief");
});

test("the page reads fully without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto(PATH);
  const main = page.locator("main");
  await expect(main).toContainText(
    "Your renewal questionnaire, answered with proof.",
  );
  await expect(main).toContainText("What you get");
  await expect(main).toContainText("Questionnaire walkthrough");
  await expect(main).toContainText("$1,500 fixed");
  await expect(main).toContainText("Does this guarantee we get coverage");
  // The drawing's alt text and question labels are real HTML.
  await expect(page.locator(".style-drawing-alt")).toContainText(
    "Questionnaire lines pass through an evidence check",
  );
  expect(await page.locator(".idw-label").count()).toBeGreaterThanOrEqual(4);
  await context.close();
});

test("contrast in both themes on the shared style", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${PATH}?cb=align-contrast-${theme}`);
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") {
      await page
        .locator("footer")
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      await page.waitForTimeout(200);
    }
    const failures = await auditContrast(page, ".style-band, .style-section");
    expect(
      failures,
      `contrast failures in ${theme}: ${JSON.stringify(failures.slice(0, 6))}`,
    ).toEqual([]);
  }
});

test("no horizontal overflow at the four widths", async ({ page }) => {
  for (const { width, height } of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${PATH}?cb=align-overflow-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths).toEqual({ scroll: width, client: width, inner: width });
  }
});
