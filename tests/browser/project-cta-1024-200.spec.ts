import { expect, test } from "@playwright/test";

// R-717: the shared section.project-cta action row overflowed at 1024x768 with
// root text at 200% — /faq/ measured documentElement.scrollWidth 1034 against a
// clientWidth of 1024, with the row's "Book a consultation" a.button-primary
// sitting at right 1034, through the card edge and clipped at the window border.
// Sixteen of the twenty pages carry that section and the row's start position
// moves with the left column's length, so the cell is pinned on every page that
// has been measured there, not on /faq/ alone.
//
// The rule that closes it is R-709's shared one (.project-cta-actions shrinks
// with min-width 0 and its button wraps its label). This spec exists so no later
// change re-pins the row to its max-content width: it is the guard, not a fix.
const PAGES = [
  "/faq/",
  "/technologies/nist-800-53/",
  "/technologies/",
  "/labs/",
  "/case-studies/",
  // Service template (rollout): the service pages no longer render the
  // shared section.project-cta (one closing section, round 1 item 2) —
  // the band's own button is guarded by the template and bar specs.
  "/industries/medical-offices/",
  // Products redesign (2026-12-30): /products/ no longer renders the shared
  // section.project-cta (its own closing section replaced it) — the page's
  // 200% overflow is guarded by products-cta-200.spec.ts.
];

for (const path of PAGES) {
  test(`${path} project-cta holds at 1024x768 with root text at 200%`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const before = await page.evaluate(() => document.documentElement.clientWidth);
    expect(before, "layout viewport").toBe(1024);

    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    await page.waitForTimeout(500);

    const state = await page.evaluate(() => {
      const de = document.documentElement;
      const cta = document.querySelector("section.project-cta");
      const row = cta?.querySelector(":scope > .project-cta-actions") ?? null;
      const button = row?.querySelector("a.button-primary") ?? null;
      const round = (n: number) => Math.round(n * 10) / 10;
      const ctaRect = cta?.getBoundingClientRect() ?? null;
      const rowRect = row?.getBoundingClientRect() ?? null;
      const buttonRect = button?.getBoundingClientRect() ?? null;
      return {
        clientWidth: de.clientWidth,
        scrollWidth: de.scrollWidth,
        hasCta: Boolean(cta && row && button),
        rowRight: rowRect ? round(rowRect.right) : null,
        buttonRight: buttonRect ? round(buttonRect.right) : null,
        buttonLeft: buttonRect ? round(buttonRect.left) : null,
        cardRight: ctaRect ? round(ctaRect.right) : null,
        cardLeft: ctaRect ? round(ctaRect.left) : null,
        label: (button?.textContent ?? "").replace(/\s+/g, " ").trim(),
      };
    });

    expect(state.hasCta, "section.project-cta with its action row and button").toBe(
      true,
    );
    expect(
      state.scrollWidth,
      `document does not overflow (scrollWidth ${state.scrollWidth} <= 1024)`,
    ).toBeLessThanOrEqual(1024);
    expect(
      state.rowRight!,
      `action row stays inside the viewport (right ${state.rowRight})`,
    ).toBeLessThanOrEqual(1024);
    expect(
      state.buttonRight!,
      `brief button stays inside the viewport (right ${state.buttonRight})`,
    ).toBeLessThanOrEqual(1024);
    // Screen confirmation: the button is inside the card, not hanging off it.
    expect(
      state.buttonRight!,
      `brief button stays inside the card (right ${state.buttonRight} <= card ${state.cardRight})`,
    ).toBeLessThanOrEqual(state.cardRight! + 0.5);
    expect(
      state.buttonLeft!,
      `brief button starts inside the card (left ${state.buttonLeft} >= card ${state.cardLeft})`,
    ).toBeGreaterThanOrEqual(state.cardLeft! - 0.5);
    // The control still exists and still says what it said (R-841 label).
    expect(state.label).toContain("Send a project brief");
  });
}
