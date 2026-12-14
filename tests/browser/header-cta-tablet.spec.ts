import { expect, test } from "@playwright/test";

// R-602: `@media (max-width: 1439px) { .header-cta { display: none } }` also hid
// the header contact control in drawer mode, where the desktop nav row does not
// exist and the CTA has the row to itself between the logotype and the trigger.
// On /about/ and /project-fit/ the box measured left 0 / right 0 / 0x0 at
// 768x1024 while the logotype sat at 30.7-177.9 inside 768. The drawer band now
// shows the CTA; the phone band (<=639) and the 1320-1439 seam keep their
// existing no-control states, and the drawer trigger's contract is untouched.
const PAGES = ["/about/", "/project-fit/"];
const CONTACT_TARGET = "/contact/#brief";

function readHeader() {
  const cta = document.querySelector("header.site-header .header-cta");
  const wordmark = document.querySelector("header.site-header .wordmark");
  const trigger = document.querySelector("header.site-header .menu-trigger");
  const box = (el: Element | null) => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      left: rect.left,
      right: rect.right,
      width: rect.width,
      height: rect.height,
      display: style.display,
      visible:
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden",
    };
  };
  return {
    href: cta?.getAttribute("href") ?? null,
    cta: box(cta),
    wordmark: box(wordmark),
    trigger: box(trigger),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
}

for (const path of PAGES) {
  test(`${path} shows the header CTA inside the 768x1024 drawer header`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    const state = await page.evaluate(readHeader);

    expect(state.cta, `${path} header CTA exists`).not.toBeNull();
    expect(
      state.cta!.width,
      `${path} CTA has a box (was 0x0)`,
    ).toBeGreaterThan(0);
    expect(state.cta!.height, `${path} CTA has height`).toBeGreaterThan(0);
    expect(state.cta!.display, `${path} CTA is not display:none`).not.toBe(
      "none",
    );
    expect(state.cta!.right, `${path} CTA right edge inside 768`).toBeLessThanOrEqual(
      768,
    );
    expect(state.cta!.left, `${path} CTA left edge inside the viewport`).toBeGreaterThanOrEqual(0);
    // R-602 logotype geometry must survive: the CTA never runs over it.
    expect(state.wordmark, `${path} wordmark present`).not.toBeNull();
    expect(
      state.cta!.left,
      `${path} CTA clears the logotype (${state.wordmark!.right})`,
    ).toBeGreaterThanOrEqual(state.wordmark!.right);
    expect(state.href, `${path} CTA keeps its contact target`).toBe(
      CONTACT_TARGET,
    );
    // The drawer trigger is still the one control at the right edge.
    expect(state.trigger, `${path} drawer trigger present`).not.toBeNull();
    expect(
      state.trigger!.visible,
      `${path} drawer trigger still visible`,
    ).toBe(true);
    expect(
      state.cta!.right,
      `${path} CTA clears the drawer trigger (${state.trigger!.left})`,
    ).toBeLessThanOrEqual(state.trigger!.left);
    expect(state.scrollWidth, `${path} no horizontal overflow`).toBeLessThanOrEqual(
      state.innerWidth,
    );
  });

  test(`${path} keeps the header contract at 1440x900 and 390x844`, async ({
    page,
  }) => {
    // 1440: the CTA is the header's contact control and must stay visible.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const wide = await page.evaluate(readHeader);
    expect(wide.cta!.visible, `${path} 1440 CTA visible`).toBe(true);
    expect(wide.cta!.right, `${path} 1440 CTA inside`).toBeLessThanOrEqual(1440);
    expect(wide.href, `${path} 1440 CTA href`).toBe(CONTACT_TARGET);
    expect(
      wide.cta!.left,
      `${path} 1440 CTA clears the logotype`,
    ).toBeGreaterThanOrEqual(wide.wordmark!.right);

    // 390: the phone band keeps its R-458 contract — drawer only, no CTA — and
    // the new band must not leak into it.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const phone = await page.evaluate(readHeader);
    expect(phone.cta!.visible, `${path} 390 CTA stays hidden`).toBe(false);
    expect(phone.trigger!.visible, `${path} 390 trigger visible`).toBe(true);
    expect(phone.trigger!.right, `${path} 390 trigger inside`).toBeLessThanOrEqual(
      390,
    );
    expect(
      phone.wordmark!.right,
      `${path} 390 logotype inside`,
    ).toBeLessThanOrEqual(390);
    expect(
      phone.scrollWidth,
      `${path} 390 no horizontal overflow`,
    ).toBeLessThanOrEqual(phone.innerWidth);
  });
}

// R-602: the drawer band is 640-1319 px, so the CTA has to survive at both ends
// of it and in the wide tablet sizes, not only at 768.
test("the drawer-band CTA fits at 641, 768, 1024 and 1199", async ({ page }) => {
  for (const width of [641, 768, 1024, 1199]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about/");
    const state = await page.evaluate(readHeader);
    expect(state.cta!.visible, `${width}px CTA visible`).toBe(true);
    expect(state.cta!.right, `${width}px CTA right inside`).toBeLessThanOrEqual(
      width,
    );
    expect(
      state.cta!.left,
      `${width}px CTA clears the logotype`,
    ).toBeGreaterThanOrEqual(state.wordmark!.right);
    expect(
      state.cta!.right,
      `${width}px CTA clears the trigger`,
    ).toBeLessThanOrEqual(state.trigger!.left);
    expect(
      state.scrollWidth,
      `${width}px no horizontal overflow`,
    ).toBeLessThanOrEqual(state.innerWidth);
  }
});

// R-602: the show rule is a container query in em precisely so that text zoom
// turns it off; a media-query em is fixed to the initial font size and would
// keep the 437 px CTA in a 688 px row, overflowing by 75 px.
test("768x1024 with root 200% text keeps the CTA out of the row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/about/");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await page.waitForTimeout(300);
  const state = await page.evaluate(readHeader);
  expect(state.scrollWidth, "200% text does not overflow").toBeLessThanOrEqual(
    state.innerWidth,
  );
  expect(state.cta!.visible, "CTA hidden at 200% text").toBe(false);
  expect(state.trigger!.visible, "drawer trigger stays visible").toBe(true);
  expect(state.wordmark!.right, "logotype inside").toBeLessThanOrEqual(
    state.innerWidth,
  );
});
