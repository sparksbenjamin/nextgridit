import { expect, test } from "@playwright/test";

// R-555: the AI positioning path died at hop 3 — /local-first/ had no control
// anywhere (main, header, footer, drawer) pointing at the red-team offering, so
// a reader following hosted / local / hybrid AI could not reach it without the
// sitemap. The page now names that destination in its own related-pages grid.

const TARGET = "/services/ai-red-team-testing/";

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`/local-first/ offers a visible in-body red-team path at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const response = await page.goto("/local-first/");
    expect(response?.status(), "/local-first/ status").toBe(200);

    const state = await page.evaluate((target) => {
      const selector = `main a[href*="${target}"], header a[href*="${target}"], footer a[href*="${target}"]`;
      const all = [...document.querySelectorAll(selector)] as HTMLElement[];
      const visible = all.filter((element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return (
          box.width > 0 &&
          box.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      });
      const inMain = visible.filter((element) => !!element.closest("main"));
      const first = inMain[0] || visible[0] || null;
      return {
        total: all.length,
        visible: visible.length,
        inMain: inMain.length,
        label: first ? (first.textContent || "").trim() : "",
        href: first ? first.getAttribute("href") : null,
        width: first ? Math.round(first.getBoundingClientRect().width) : 0,
        height: first ? Math.round(first.getBoundingClientRect().height) : 0,
      };
    }, TARGET);

    const label = `/local-first/ at ${viewport.width}x${viewport.height}`;
    expect(state.total, `${label}: a control with the red-team href`).toBeGreaterThanOrEqual(1);
    expect(state.visible, `${label}: that control is visible`).toBeGreaterThanOrEqual(1);
    expect(state.inMain, `${label}: it lives in main, not header/footer only`).toBeGreaterThanOrEqual(1);
    expect(state.href, `${label}: href`).toContain(TARGET);
    expect(state.label.length, `${label}: the label is non-empty`).toBeGreaterThan(0);
    expect(state.width, `${label}: the control has a hit area`).toBeGreaterThan(40);
    expect(state.height, `${label}: the control has a hit area`).toBeGreaterThan(16);

    // The control must actually deliver a real destination. A Next Link
    // navigates client-side, so there is no `document` response to await —
    // assert the destination's own status, then that the click lands there.
    const destination = await page.request.get(TARGET);
    expect(destination.status(), `${label}: destination answers 200`).toBe(200);
    await Promise.all([
      page.waitForURL((url) => url.pathname === TARGET, { timeout: 30_000 }),
      page.click(`main a[href*="${TARGET}"]`),
    ]);
    await page.waitForLoadState("load");
    expect(new URL(page.url()).pathname, `${label}: landed on the offering`).toBe(
      TARGET,
    );
    // A Next Link swaps the tree client-side: waitForURL resolves at the start
    // of the transition, so the destination's own h1 has to be awaited as
    // *visible with a real box* before counting it. A fixed sleep is not a
    // guard — the layout can still be the outgoing tree when it expires.
    const destinationH1 = page.locator("main h1").first();
    await destinationH1.waitFor({ state: "visible" });
    await expect
      .poll(
        async () => {
          const box = await destinationH1.boundingBox();
          return !!box && box.width > 0 && box.height > 0;
        },
        { message: "destination h1 has a non-zero box" },
      )
      .toBe(true);
    const h1 = await page.evaluate(() => {
      const headings = [...document.querySelectorAll("main h1")] as HTMLElement[];
      const shown = headings.filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      });
      return {
        count: shown.length,
        text: shown[0] ? (shown[0].textContent || "").trim() : "",
      };
    });
    expect(h1.count, `${label}: one visible main h1`).toBe(1);
    expect(h1.text.length, `${label}: the h1 is non-empty`).toBeGreaterThan(0);
  });
}
