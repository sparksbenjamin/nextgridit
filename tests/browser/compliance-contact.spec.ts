import { expect, test } from "@playwright/test";

// R-634: /compliance/ was the only page on the sitemap with no visible in-body
// contact control — header and footer were the only routes to the door. The page
// now closes with the shared ProjectCTA, the same component that closed this
// class on /labs/, /products/ and the product detail pages.
const WIDTHS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

for (const { width, height } of WIDTHS) {
  test(`/compliance/ offers a visible in-body contact control at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/compliance/");
    expect(response?.status(), "/compliance/").toBe(200);
    await page.evaluate(() => document.fonts.ready);

    const control = await page.evaluate(() => {
      const main = document.querySelector("main");
      if (!main) return null;
      const anchors = [...main.querySelectorAll('a[href^="/contact"]')].filter(
        (anchor) => {
          const rect = anchor.getBoundingClientRect();
          const style = getComputedStyle(anchor);
          return (
            rect.width > 1 &&
            rect.height > 1 &&
            style.visibility !== "hidden" &&
            style.display !== "none"
          );
        },
      );
      const first = anchors[0];
      return {
        count: anchors.length,
        href: first?.getAttribute("href") ?? null,
        text: (first?.textContent ?? "").replace(/\s+/g, " ").trim(),
        inHeader: Boolean(first?.closest("header")),
        inFooter: Boolean(first?.closest("footer")),
        // The element immediately before the control, so a single Tab from it
        // proves the control is keyboard-reachable in reading order.
        beforeHref: (() => {
          const focusables = [
            ...main.querySelectorAll<HTMLElement>("a[href], button"),
          ].filter((element) => element.getBoundingClientRect().height > 1);
          const index = focusables.indexOf(first as HTMLElement);
          if (index > 0) return focusables[index - 1].getAttribute("href");
          return null;
        })(),
      };
    });

    expect(control, "/compliance/ has a main landmark").not.toBeNull();
    expect(
      control!.count,
      `${width}px: at least one visible in-body contact control`,
    ).toBeGreaterThanOrEqual(1);
    expect(control!.inHeader, `${width}px: not in the header`).toBe(false);
    expect(control!.inFooter, `${width}px: not in the footer`).toBe(false);
    expect(control!.text, `${width}px: the control carries a label`).not.toBe("");
    expect(control!.text, `${width}px: not a bare URL`).not.toMatch(/^https?:\/\//);

    // Keyboard: one Tab from the preceding control lands on it, with the site's
    // 3 px focus ring.
    if (control!.beforeHref) {
      await page.locator(`main a[href="${control!.beforeHref}"]`).first().focus();
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active) return null;
        const style = getComputedStyle(active);
        return {
          href: active.getAttribute("href"),
          tag: active.tagName,
          outlineWidth: parseFloat(style.outlineWidth),
          outlineStyle: style.outlineStyle,
        };
      });
      expect(ring?.href, `${width}px: Tab reaches the contact control`).toMatch(
        /^\/contact/,
      );
      expect(
        ring!.outlineWidth >= 3 && ring!.outlineStyle !== "none",
        `${width}px: focus ring is at least 3px (${ring!.outlineWidth}px ${ring!.outlineStyle})`,
      ).toBe(true);
    }

    // Activation lands on the door the label names, clear of the sticky header.
    const href = control!.href!;
    expect(href, `${width}px: root-relative contact href`).toMatch(/^\/contact/);
    const target = await page.request.get(href.includes("#") ? href.split("#")[0] : href);
    expect(target.status(), `${width}px: ${href} answers 200`).toBe(200);

    await page.locator(`main a[href="${href}"]`).first().click();
    await page.waitForURL(/\/contact\//);
    // The sticky-header clearance is the R-42 contract for #brief.
    await page.waitForTimeout(400);
    const landing = await page.evaluate(() => {
      const header = document.querySelector("header.site-header");
      const brief = document.getElementById("brief");
      return {
        path: location.pathname,
        hash: location.hash,
        clearance:
          header && brief
            ? brief.getBoundingClientRect().top -
              header.getBoundingClientRect().bottom
            : null,
      };
    });
    expect(landing.path, `${width}px: lands on /contact/`).toBe("/contact/");
    if (href.includes("#brief")) {
      expect(landing.hash, `${width}px: the hash is #brief`).toBe("#brief");
      expect(
        landing.clearance,
        `${width}px: #brief clears the header by at least 8px (${landing.clearance})`,
      ).toBeGreaterThanOrEqual(8);
    }
  });
}
