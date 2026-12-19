import { expect, test } from "@playwright/test";

// R-564: at 390x844 the hero's readiness CTA measured top 802 / bottom 876
// against innerHeight 844 — the primary action sat 32 px below the fold. The
// phone band now spends less vertical space ahead of it. These two assertions
// are the pair the fix must not trade against each other: the CTA inside the
// first screen *and* the hosted/local/hybrid row still inside it, with no
// horizontal overflow at either text size.

type Box = { top: number; bottom: number; height: number } | null;

const read = () => {
  const box = (el: Element | null): Box => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
  };
  const main = document.querySelector("main");
  // R-835: the lead offer's CTA is the hero's primary action now — the old
  // readiness CTA is a demoted text link below the AI choices row.
  const cta = document.querySelector("main .hero-lead-offer .button-primary");
  const offer = document.querySelector("main .hero-lead-offer");
  const choices = document.querySelector("main .hero-ai-choices");
  const doc = document.documentElement;
  return {
    innerHeight: window.innerHeight,
    cta: box(cta ?? null),
    offer: box(offer),
    ctaLabel: cta ? (cta.textContent || "").trim().slice(0, 60) : null,
    choices: box(choices),
    h1: main ? main.querySelectorAll("h1").length : 0,
    doc: {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      innerWidth: window.innerWidth,
    },
  };
};

test("hero lead-offer CTA sits inside the first screen", async ({ page }) => {
  // R-835 replaces the R-564 filed cell: the element that must be wholly
  // visible without scrolling is the lead offer (label, line, CTA, note).
  // The AI choices row and the demoted readiness links sit below it and are
  // no longer required inside the 390x844 fold — the offer displaced them.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?cb=r564-390");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const phone = await page.evaluate(read);

  expect(phone.cta, "390x844: the lead-offer CTA exists").not.toBeNull();
  expect(phone.offer, "390x844: the lead-offer block exists").not.toBeNull();
  expect(phone.ctaLabel, "390x844: CTA label").toBe(
    "Bring your renewal questionnaire",
  );
  expect(phone.cta!.top, "390x844: CTA top >= 0").toBeGreaterThanOrEqual(0);
  expect(
    phone.cta!.bottom,
    `390x844: CTA bottom ${phone.cta!.bottom} inside ${phone.innerHeight}`,
  ).toBeLessThanOrEqual(phone.innerHeight);
  expect(
    phone.offer!.bottom,
    `390x844: offer block bottom ${phone.offer!.bottom} inside ${phone.innerHeight}`,
  ).toBeLessThanOrEqual(phone.innerHeight);
  expect(phone.h1, "390x844: one main h1").toBe(1);
  expect(phone.doc, "390x844: document containment").toEqual({
    scrollWidth: 390,
    clientWidth: 390,
    innerWidth: 390,
  });

  // Root-200% text at phone widths stays contained — the fix must not buy the
  // vertical room with a horizontal overflow.
  await page.evaluate(() => {
    document.documentElement.style.setProperty("font-size", "32px", "important");
  });
  await page.waitForTimeout(250);
  const zoomed = await page.evaluate(read);
  expect(zoomed.doc, "390x844 at 200%: document containment").toEqual({
    scrollWidth: 390,
    clientWidth: 390,
    innerWidth: 390,
  });
  await page.evaluate(() => {
    document.documentElement.style.removeProperty("font-size");
  });

  // The wider laptops already passed; keep them as guards so a future phone
  // tweak cannot pull the CTA out of those viewports.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(`/?cb=r564-${viewport.width}`);
    await page.evaluate(() => document.fonts.ready);
    const state = await page.evaluate(read);
    const label = `${viewport.width}x${viewport.height}`;
    expect(state.cta, `${label}: CTA exists`).not.toBeNull();
    expect(
      state.cta!.bottom,
      `${label}: CTA bottom ${state.cta!.bottom} inside ${state.innerHeight}`,
    ).toBeLessThanOrEqual(state.innerHeight);
    expect(
      state.choices!.bottom,
      `${label}: AI choices bottom ${state.choices!.bottom} inside ${state.innerHeight}`,
    ).toBeLessThanOrEqual(state.innerHeight);
  }
});
