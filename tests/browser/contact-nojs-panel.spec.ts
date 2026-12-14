import { expect, test } from "@playwright/test";

// R-568: with scripting off, `/contact/` rendered the booking panel as a second
// full panel (`#book-panel` computed display:flex, 350x344.5 at 390) above the
// brief, because a no-script rule forced it open. The no-JS page now shows the
// brief, its working doors (booking, mailto:, tel:) and no booking panel.

test.use({ javaScriptEnabled: false });

const read = () => {
  const box = (el: Element | null) => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible =
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity) !== 0 &&
      rect.width > 0 &&
      rect.height > 0;
    return {
      display: style.display,
      visibility: style.visibility,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      visible,
    };
  };
  const visibleLinks = (selector: string) =>
    [...document.querySelectorAll<HTMLAnchorElement>(selector)].filter((el) => {
      const b = box(el);
      return !!b && b.visible;
    }).length;
  const submit =
    document.querySelector<HTMLElement>("form#brief button[type=submit]") ||
    document.querySelector<HTMLElement>(
      "form#brief fieldset > button[type=submit]",
    );
  const brief = document.querySelector<HTMLElement>("form#brief");
  return {
    briefs: document.querySelectorAll("#brief").length,
    briefBox: box(brief),
    submitBox: box(submit),
    bookPanel: box(document.querySelector("#book-panel")),
    bookingDoors: visibleLinks(
      'main a[href^="https://bookings.cloud.microsoft"]',
    ),
    anyBooking: visibleLinks('main a[href^="https://bookings.cloud.microsoft"]'),
    mailtoDoors: visibleLinks('main a[href^="mailto:"]'),
    telDoors: visibleLinks('main a[href^="tel:"]'),
  };
};

test("/contact/ with JS off: brief only, no booking panel at 1440 and 390", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const response = await page.goto("/contact/?cb=r568-nojs");
    expect(response?.status(), "/contact/ status").toBe(200);
    const state = await page.evaluate(read);
    const label = `${viewport.width}x${viewport.height} no-JS`;

    expect(state.briefs, `${label}: exactly one #brief`).toBe(1);
    expect(state.briefBox?.visible, `${label}: the brief form is visible`).toBe(
      true,
    );
    // R-489 contract: the dead submit control stays hidden.
    expect(
      state.submitBox?.visible ?? false,
      `${label}: the submit control is hidden`,
    ).toBe(false);
    // The doors that do work are still there.
    expect(state.mailtoDoors, `${label}: a mailto: door`).toBeGreaterThanOrEqual(
      1,
    );
    expect(state.telDoors, `${label}: a tel: door`).toBeGreaterThanOrEqual(1);
    expect(
      state.anyBooking,
      `${label}: a booking door`,
    ).toBeGreaterThanOrEqual(1);
    // Measured on the computed box, not the attribute.
    expect(
      state.bookPanel?.visible ?? false,
      `${label}: #book-panel has no visible box (display ${state.bookPanel?.display}, ${state.bookPanel?.width}x${state.bookPanel?.height})`,
    ).toBe(false);
  }
});
