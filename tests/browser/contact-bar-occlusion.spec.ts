import { expect, test } from "@playwright/test";

// R-620/R-621/R-622: the fixed .mobile-contact-bar overlapped its own content on
// short screens - at 320x568 it swallowed the centre of the first case-study
// card, in landscape it sat on the page's "Book a consultation" button and on
// the cards, and on 568x320 it reached into the hero h1. The bar must never be
// the thing a finger or a focus ring meets: a painted bar has to sit clear of
// the elements, and when the page shows its own booking control the bar stops
// painting and hit-testing altogether.

async function settle(page: import("@playwright/test").Page) {
  await page.waitForTimeout(500);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = -1;
        let stable = 0;
        const tick = () => {
          const y = Math.round(window.scrollY);
          stable = y === last ? stable + 1 : 0;
          last = y;
          if (stable >= 5) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

test("the fixed contact bar never sits on the content it overlaps", async ({
  page,
}) => {
  test.setTimeout(180_000);

  // 1 + 2: at rest the bar is not what the element's centre resolves to.
  for (const [path, width, height, selector] of [
    ["/case-studies/", 320, 568, "a.case-study-card"],
    ["/case-studies/", 568, 320, 'main a[href="/contact/#brief"]'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`${path}?cb=r620-hit-${width}`);
    // Batch 2: the hub opens with the band, so the first card can start
    // below the fold — bring the probed element on screen before the
    // hit-test (the occlusion risk only exists for visible content).
    await page.evaluate((sel) => {
      const el = [...document.querySelectorAll(sel)].find((node) => {
        const r = node.getBoundingClientRect();
        return r.height > 0 && r.bottom > 0;
      });
      el?.scrollIntoView({ block: "center" });
    }, selector);
    await page.evaluate(() => document.fonts.ready);
    await settle(page);

    const result = await page.evaluate(
      ([sel, wantText]) => {
        const bar = (() => {
          const el = document.querySelector(".mobile-contact-bar");
          if (!el) return null;
          const style = getComputedStyle(el);
          if (style.display === "none") return null;
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom };
        })();
        // Batch 2: the case-studies hub opens with the band now, so the
        // first card can sit below the fold — only cards actually on
        // screen can be occluded by the bar.
        const candidates = [...document.querySelectorAll(sel)].filter(
          (el) => {
            const r = el.getBoundingClientRect();
            return (
              r.height > 0 &&
              r.top < window.innerHeight &&
              r.bottom > 0
            );
          },
        );
        const target = wantText ? candidates[0] : candidates[0];
        if (!target) return { found: false };
        const r = target.getBoundingClientRect();
        const point = {
          x: Math.round(r.left + r.width / 2),
          y: Math.round(r.top + r.height / 2),
        };
        const hit = document.elementFromPoint(point.x, point.y);
        return {
          found: true,
          point,
          bar,
          inside: !!hit && (hit === target || target.contains(hit)),
          hitTag: hit?.tagName ?? null,
          hitInBar: !!(hit as Element | null)?.closest?.(".mobile-contact-bar"),
        };
      },
      [selector, false] as const,
    );

    expect(result.found, `${path} ${width}x${height} has ${selector}`).toBe(
      true,
    );
    expect(
      result.hitInBar,
      `${path} ${width}x${height}: the bar is not what the centre hits`,
    ).toBe(false);
    expect(
      result.inside,
      `${path} ${width}x${height}: centre (${result.point?.x}, ${result.point?.y}) resolves inside the element, saw ${result.hitTag}`,
    ).toBe(true);
  }

  // 3: cards and headings clear a painted bar after a centre scroll.
  const cells = [
    ["/case-studies/", 667, 375, "cards"],
    ["/case-studies/", 812, 375, "cards"],
    ["/", 568, 320, "h1"],
    ["/products/aegis-waf/", 568, 320, "h1"],
  ] as const;

  for (const [path, width, height, kind] of cells) {
    await page.setViewportSize({ width, height });
    await page.goto(`${path}?cb=r620-scroll-${width}`);
    await page.evaluate(() => document.fonts.ready);
    await settle(page);

    const count = await page.locator("main h1").count();
    const targets =
      kind === "cards"
        ? await page.locator("a.case-study-card").count()
        : Math.min(count, 1);
    expect(targets, `${path} ${width}x${height} has a target`).toBeGreaterThan(
      0,
    );

    for (let index = 0; index < targets; index += 1) {
      const selector = kind === "cards" ? "a.case-study-card" : "main h1";
      await page.evaluate(
        ([sel, idx]) => {
          // Centre the element's actual box. scrollIntoView would honour
          // the [id] scroll-margin-top (7rem, there for deep links), which
          // sits the card ~56px below centre and under the bar.
          const el = document.querySelectorAll(sel)[idx] as HTMLElement | undefined;
          if (!el) return;
          const r = el.getBoundingClientRect();
          const docTop = r.top + window.scrollY;
          window.scrollTo(
            0,
            Math.max(0, docTop - (window.innerHeight - r.height) / 2),
          );
        },
        [selector, index] as const,
      );
      await settle(page);

      const measured = await page.evaluate(
        ([sel, idx]) => {
          const el = document.querySelectorAll(sel)[idx] as HTMLElement;
          const r = el.getBoundingClientRect();
          const bar = (() => {
            const node = document.querySelector(".mobile-contact-bar");
            if (!node) return null;
            const style = getComputedStyle(node);
            if (style.display === "none") return null;
            const br = node.getBoundingClientRect();
            return { top: br.top, bottom: br.bottom };
          })();
          el.focus({ preventScroll: true });
          const ring = getComputedStyle(el);
          return {
            top: r.top,
            bottom: r.bottom,
            bar,
            outlineWidth: Number.parseFloat(ring.outlineWidth) || 0,
            outlineOffset:
              Number.parseFloat(ring.outlineOffset) || 0,
            text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32),
          };
        },
        [selector, index] as const,
      );

      if (!measured.bar) {
        // The bar is not painted here, so it cannot occlude or take the ring.
        continue;
      }

      const label = `${path} ${width}x${height} "${measured.text}"`;
      expect(
        measured.bottom <= measured.bar.top ||
          measured.top >= measured.bar.bottom,
        `${label} clears the bar: element ${measured.top.toFixed(1)}-${measured.bottom.toFixed(1)}, bar top ${measured.bar.top.toFixed(1)}`,
      ).toBe(true);

      // The 3 px focus ring is drawn outside the box, so its lower edge has to
      // clear the bar too.
      const ringBottom =
        measured.bottom +
        (measured.outlineWidth ? measured.outlineWidth + measured.outlineOffset : 0);
      expect(
        ringBottom <= measured.bar.top,
        `${label} focus ring (${ringBottom.toFixed(1)}) is not drawn under the bar (${measured.bar.top.toFixed(1)})`,
      ).toBe(true);
    }
  }
});

test("the bar band leaves the page geometry alone", async ({ page }) => {
  test.setTimeout(120_000);
  for (const [path, width, height] of [
    ["/case-studies/", 320, 568],
    ["/case-studies/", 768, 1024],
    ["/case-studies/", 568, 320],
    ["/case-studies/", 667, 375],
    ["/case-studies/", 812, 375],
  ] as const) {
    await page.setViewportSize({ width, height });
    const response = await page.goto(`${path}?cb=r620-width-${width}`);
    expect(response?.status(), `${path} ${width}`).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths, `${path} at ${width}x${height} width equality`).toEqual({
      scroll: width,
      client: width,
      inner: width,
    });
  }
});
