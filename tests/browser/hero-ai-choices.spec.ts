import { expect, test } from "@playwright/test";

// R-506: the homepage hero's two deployment tiles ("Hosted" and "Local & hybrid")
// rendered as inert text — two <li> with zero <a>/<button> inside either, while
// the only nearby link was the separate "Compare hosted and local AI" CTA. Each
// tile is now one link to the page that substantiates it, and the whole tile is
// the target.
// `tileCopy` is the hero wording the tile must keep; `pageCopy` is what the
// destination itself publishes about that option — the hero sentence is hero
// copy and does not appear verbatim on either destination page.
const TILES = [
  {
    label: "Hosted",
    href: "/services/private-ai/",
    tileCopy: /Frontier capability when your data policy permits it\./,
    pageCopy: /Claude, OpenAI, Grok/,
  },
  {
    label: "Local & hybrid",
    href: "/local-first/",
    tileCopy: /Sensitive records stay close to the source\./,
    pageCopy: /local-first/i,
  },
] as const;

test.describe("homepage hero deployment choices are real links", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    test(`tile links at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const items = page.locator(".hero-ai-choices > li");
      await expect(items, "two hero choice tiles").toHaveCount(2);

      const measured = await page.evaluate(() => {
        const visible = (element: Element) => {
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return (
            box.width > 2 &&
            box.height > 2 &&
            style.visibility !== "hidden" &&
            style.display !== "none"
          );
        };
        return [...document.querySelectorAll(".hero-ai-choices > li")].map(
          (item) => {
            const anchors = [...item.querySelectorAll("a[href]")];
            const link = anchors.find(visible);
            return {
              itemVisible: visible(item),
              anchors: anchors.length,
              href: link?.getAttribute("href") ?? null,
              // The accessible name comes from the link's own text, so the tile
              // label has to be inside it.
              text: link?.textContent?.replace(/\s+/g, " ").trim() ?? "",
              ringWidth: link
                ? (() => {
                    (link as HTMLElement).focus();
                    return parseFloat(
                      getComputedStyle(link).outlineWidth || "0",
                    );
                  })()
                : 0,
            };
          },
        );
      });

      expect(measured, "two tiles rendered").toHaveLength(2);

      // Focus ring: walk the real tab order to each tile link (a programmatic
      // .focus() can report :focus-visible for the wrong reason) and require a
      // >= 3 px ring.
      for (const tile of TILES) {
        await page.evaluate(() => {
          (document.activeElement as HTMLElement | null)?.blur();
          document.body.focus();
        });
        let found = false;
        for (let step = 0; step < 80 && !found; step += 1) {
          await page.keyboard.press("Tab");
          found = await page.evaluate(
            (href) =>
              document.activeElement instanceof HTMLAnchorElement &&
              document.activeElement.getAttribute("href") === href,
            tile.href,
          );
        }
        expect(found, `${tile.label}: reachable by Tab`).toBe(true);
        const ring = await page.evaluate(() => {
          const element = document.activeElement as HTMLElement;
          const style = getComputedStyle(element);
          return {
            focusVisible: element.matches(":focus-visible"),
            outlineWidth: parseFloat(style.outlineWidth || "0"),
            outlineStyle: style.outlineStyle,
          };
        });
        expect(ring.focusVisible, `${tile.label}: :focus-visible`).toBe(true);
        expect(
          ring.outlineWidth,
          `${tile.label}: focus ring >= 3px (${ring.outlineWidth}px ${ring.outlineStyle})`,
        ).toBeGreaterThanOrEqual(3);
      }
      for (const [index, tile] of TILES.entries()) {
        const item = measured[index];
        expect(item.itemVisible, `${tile.label}: tile visible`).toBe(true);
        expect(item.anchors, `${tile.label}: exactly one link in the tile`).toBe(1);
        expect(item.href, `${tile.label}: destination`).toBe(tile.href);
        expect(item.text, `${tile.label}: accessible name carries the label`).toContain(
          tile.label,
        );
        expect(
          item.text,
          `${tile.label}: the tile keeps its hero wording`,
        ).toMatch(tile.tileCopy);
      }
    });
  }

  test("each tile reaches its page and that page reaches the brief", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const tile of TILES) {
      // Destination is 200 and carries the copy the tile promised.
      const target = await request.get(tile.href, { maxRedirects: 0 });
      expect(target.status(), `${tile.href} status`).toBe(200);
      const html = await target.text();
      expect(html, `${tile.href} substantiating copy`).toMatch(tile.pageCopy);

      // Visible click path: tile → destination → in-body primary action → brief.
      await page.goto("/");
      const link = page.locator(
        `.hero-ai-choices > li a[href="${tile.href}"]`,
      );
      await expect(link, `${tile.label}: visible tile link`).toBeVisible();
      await Promise.all([page.waitForURL(`**${tile.href}`), link.click()]);
      expect(new URL(page.url()).pathname, `${tile.label}: landed`).toBe(
        tile.href,
      );

      // The in-body primary action is the page's own contact CTA, which carries
      // the brief fragment; take the visible one in `main` and never the bare
      // `/contact/` copy that the header/footer also render.
      const action = page.locator('main a[href="/contact/#brief"]').first();
      await expect(action, `${tile.href}: in-body brief action`).toBeVisible();
      await Promise.all([
        page.waitForURL(/\/contact\//),
        action.click(),
      ]);
      await page.waitForFunction(() => location.hash === "#brief", null, {
        timeout: 10000,
      });
      expect(new URL(page.url()).pathname, "landed on the contact page").toBe(
        "/contact/",
      );
      expect(new URL(page.url()).hash, "brief fragment").toBe("#brief");

      await page.waitForTimeout(600);
      const clearance = await page.evaluate(() => {
        const brief = document.querySelector("#brief");
        const header = document.querySelector("header");
        if (!brief || !header) return null;
        return {
          briefTop: Math.round(brief.getBoundingClientRect().top),
          headerBottom: Math.round(header.getBoundingClientRect().bottom),
        };
      });
      expect(clearance, "#brief and header present").not.toBeNull();
      expect(
        clearance!.briefTop - clearance!.headerBottom,
        `#brief clears the sticky header (top ${clearance!.briefTop}, header ${clearance!.headerBottom})`,
      ).toBeGreaterThanOrEqual(16);
    }
  });

  test("the hero row still fits the first viewport", async ({ page }) => {
    for (const [width, height] of [
      [1280, 800],
      [1366, 768],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate(() => {
        const row = document.querySelector(".hero-ai-choices")!;
        const box = row.getBoundingClientRect();
        return {
          bottom: Math.round(box.bottom),
          innerHeight: window.innerHeight,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(
        state.bottom,
        `${width}x${height}: choice row ends inside the first viewport`,
      ).toBeLessThanOrEqual(state.innerHeight);
      expect(
        state.scrollWidth,
        `${width}x${height}: no horizontal overflow`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const narrow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      narrow.scrollWidth,
      "390: no horizontal overflow",
    ).toBeLessThanOrEqual(narrow.innerWidth);
  });
});
