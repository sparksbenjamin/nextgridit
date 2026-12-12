import { expect, test } from "@playwright/test";

// R-373: `#book-panel` is a panel id, not a door id, so a direct load of
// /contact/#book-panel fell through to the default (brief) door: the booking
// panel existed but computed display:none / 0×0 and the page kept
// data-door="brief". The hash is now normalised through the panel-id aliases
// (#book-panel → book, #brief-panel → brief) before the active door is derived;
// the supported #book / #brief / #agent hashes are unchanged.

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const panel = document.getElementById("book-panel");
    const header =
      document.querySelector("header.site-header") ??
      document.querySelector("header");
    const style = panel ? getComputedStyle(panel) : null;
    const box = panel ? panel.getBoundingClientRect() : null;
    return {
      door: document.documentElement.dataset.door ?? null,
      display: style?.display ?? null,
      box: box
        ? { top: box.top, width: box.width, height: box.height }
        : null,
      headerBottom: header ? header.getBoundingClientRect().bottom : 0,
      innerHeight: window.innerHeight,
      widths: {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        inner: window.innerWidth,
      },
    };
  });
}

for (const viewport of VIEWPORTS) {
  test(`/contact/#book-panel opens the booking panel at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r373-book-panel#book-panel");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const m = await measure(page);
    const label = `${viewport.width}x${viewport.height}`;

    expect(m.door, `${label} active door`).toBe("book");
    expect(m.display, `${label} #book-panel display`).not.toBe("none");
    expect(m.box, `${label} #book-panel box`).not.toBeNull();
    expect(m.box!.width, `${label} panel width`).toBeGreaterThan(0);
    expect(m.box!.height, `${label} panel height`).toBeGreaterThan(0);
    expect(
      m.box!.top,
      `${label} panel top ${Math.round(m.box!.top)} vs header ${Math.round(m.headerBottom)}`,
    ).toBeGreaterThanOrEqual(m.headerBottom - 1);
    expect(
      m.box!.top,
      `${label} panel top inside the viewport`,
    ).toBeLessThan(m.innerHeight);
    expect(m.widths, `${label} width equality`).toEqual({
      scroll: viewport.width,
      client: viewport.width,
      inner: viewport.width,
    });
  });

  test(`/contact/#book keeps working at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r373-book#book");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const m = await measure(page);
    const label = `${viewport.width}x${viewport.height} (#book)`;

    expect(m.door, `${label} active door`).toBe("book");
    expect(m.display, `${label} #book-panel display`).not.toBe("none");
    expect(m.box!.width, `${label} panel width`).toBeGreaterThan(0);
    expect(
      m.box!.top,
      `${label} panel top ${Math.round(m.box!.top)} vs header ${Math.round(m.headerBottom)}`,
    ).toBeGreaterThanOrEqual(m.headerBottom - 1);
    expect(m.box!.top, `${label} panel top inside viewport`).toBeLessThan(
      m.innerHeight,
    );
  });
}

test("the brief door and its panel alias are unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const hash of ["#brief", "#brief-panel"]) {
    await page.goto(`/contact/?cb=r373-brief${hash}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const panel = document.getElementById("brief-panel");
      const style = panel ? getComputedStyle(panel) : null;
      const box = panel ? panel.getBoundingClientRect() : null;
      return {
        door: document.documentElement.dataset.door ?? null,
        display: style?.display ?? null,
        height: box ? box.height : 0,
      };
    });
    expect(m.door, `${hash} keeps the brief door`).toBe("brief");
    expect(m.display, `${hash} brief panel display`).not.toBe("none");
    expect(m.height, `${hash} brief panel height`).toBeGreaterThan(0);
  }
});
