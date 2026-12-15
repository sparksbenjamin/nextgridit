import { expect, test } from "@playwright/test";

// R-703: the nearby-city pins on /service-areas/<city>/ were keyboard-reachable
// and had the right href and accessible name, but a pointer click at a pin's
// centre did not navigate — the hit-test resolved to the current-city marker's
// decorative r=32 ring (fill="transparent" still counts as a painted fill), so
// clicks on neighbouring pins landed on a circle with no anchor above it. The
// current marker is decoration; it is now out of the hit-test and the anchors win
// at their own centre.
const CASES = [
  {
    from: "/service-areas/clemson-sc/",
    pin: "/service-areas/seneca-sc/",
    city: "Seneca",
  },
  {
    from: "/service-areas/anderson-sc/",
    pin: "/service-areas/seneca-sc/",
    city: "Seneca",
  },
] as const;

for (const item of CASES) {
  test(`${item.from} navigates when its ${item.city} pin is clicked at its centre`, async ({
    page,
  }) => {
    await page.goto(item.from);

    const pin = page.locator(`svg.rsm-svg a[href="${item.pin}"]`).first();
    await expect(pin, `${item.from} renders the ${item.city} pin`).toBeVisible({
      timeout: 30_000,
    });
    await pin.scrollIntoViewIfNeeded();

    const box = await pin.boundingBox();
    expect(box, `${item.from} ${item.city} pin has a box`).not.toBeNull();

    // What the browser actually hit-tests at the pin's centre — the assertion
    // that failed on production: this must be the anchor, not a decorative
    // circle belonging to the current-city marker.
    const hit = await page.evaluate(
      ([href, x, y]) => {
        const anchor = document.querySelector(
          `svg.rsm-svg a[href="${href}"]`,
        ) as SVGAElement | null;
        const found = document.elementFromPoint(x, y) as Element | null;
        return {
          foundInsidePin: !!anchor && !!found && (found === anchor || anchor.contains(found)),
          foundInCurrentMarker:
            !!found?.closest?.("g.rsm-marker") && !found.closest("a"),
          tag: found?.tagName ?? null,
        };
      },
      [item.pin, box!.x + box!.width / 2, box!.y + box!.height / 2] as const,
    );
    expect(
      hit.foundInCurrentMarker,
      `${item.from} pin centre is not the current-city marker (saw ${hit.tag})`,
    ).toBe(false);
    expect(
      hit.foundInsidePin,
      `${item.from} pin centre hit-tests inside the anchor (saw ${hit.tag})`,
    ).toBe(true);

    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(page, `${item.from} click navigates to ${item.pin}`).toHaveURL(
      new RegExp(`${item.pin.replace(/\//g, "\\/")}$`),
      { timeout: 15_000 },
    );
    expect(await page.locator("main h1").count(), "arrived page has one h1").toBe(
      1,
    );
  });
}

test("the nearby pins keep their keyboard path", async ({ page }) => {
  await page.goto("/service-areas/clemson-sc/");
  const pin = page.locator('svg.rsm-svg a[href="/service-areas/seneca-sc/"]').first();
  await expect(pin).toBeVisible({ timeout: 30_000 });
  await pin.focus();
  const ring = await pin.evaluate((el) => {
    const style = getComputedStyle(el as unknown as Element);
    return {
      width: Number.parseFloat(style.outlineWidth) || 0,
      style: style.outlineStyle,
      name: (el as unknown as Element).getAttribute("aria-label"),
    };
  });
  expect(ring.name).toBe("View Seneca, South Carolina service area");
  expect(ring.style, "pin keeps a visible focus ring").toBe("solid");
  expect(ring.width, "pin ring is at least 3 px").toBeGreaterThanOrEqual(3);

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/service-areas\/seneca-sc\/$/, {
    timeout: 15_000,
  });
});
